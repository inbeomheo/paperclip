import argparse
import json
import shutil
import subprocess
from pathlib import Path

BASE_URL = "http://127.0.0.1:5173"
REPORT_DIR = Path("playwright-report/perf-lighthouse")
RAW_DIR = REPORT_DIR / "raw"
SUMMARY_FILE = REPORT_DIR / "lighthouse_summary.json"


def run_lighthouse(url: str, output_path: Path, desktop: bool, headed: bool):
    npx_bin = shutil.which("npx.cmd") or shutil.which("npx")
    if not npx_bin:
        raise RuntimeError("npx executable not found in PATH")

    chrome_flags = "--no-sandbox --disable-gpu --disable-dev-shm-usage --window-size=1365,900"
    if not headed:
        chrome_flags = "--headless " + chrome_flags

    cmd = [
        npx_bin,
        "--yes",
        "lighthouse",
        url,
        "--quiet",
        "--only-categories=performance",
        "--output=json",
        f"--output-path={output_path}",
        f"--chrome-flags={chrome_flags}",
        "--throttling-method=provided",
        "--max-wait-for-load=120000",
        "--disable-storage-reset",
    ]
    if desktop:
        cmd.append("--preset=desktop")

    result = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if result.returncode == 0:
        return

    err = result.stderr.strip() or result.stdout.strip()
    if "NO_FCP" in err and not headed:
        raise RuntimeError(
            f"Lighthouse failed for {url}: {err}\n"
            "Hint: try headed mode (`python tests/perf_lighthouse_check.py --headed`) in local GUI."
        )
    raise RuntimeError(f"Lighthouse failed for {url}: {err}")


def parse_summary(report_file: Path):
    data = json.loads(report_file.read_text(encoding="utf-8"))
    audits = data.get("audits", {})
    categories = data.get("categories", {})
    perf = categories.get("performance", {})

    def get_numeric(audit_id: str):
        v = audits.get(audit_id, {}).get("numericValue")
        return round(v, 2) if isinstance(v, (int, float)) else None

    return {
        "performance_score": round((perf.get("score") or 0) * 100, 1) if perf.get("score") is not None else None,
        "fcp_ms": get_numeric("first-contentful-paint"),
        "lcp_ms": get_numeric("largest-contentful-paint"),
        "speed_index_ms": get_numeric("speed-index"),
        "tbt_ms": get_numeric("total-blocking-time"),
        "cls": get_numeric("cumulative-layout-shift"),
        "tti_ms": get_numeric("interactive"),
    }


def main():
    parser = argparse.ArgumentParser(description="Run Lighthouse performance checks")
    parser.add_argument("--headed", action="store_true", help="Run Lighthouse with visible browser (no headless)")
    parser.add_argument("--allow-fail", action="store_true", help="Return success exit code even if some targets fail")
    args = parser.parse_args()

    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    targets = [
        ("desktop_dashboard", f"{BASE_URL}/", True),
        ("mobile_home", f"{BASE_URL}/m", False),
    ]

    summary = {}
    errors = 0

    for name, url, is_desktop in targets:
        out_file = RAW_DIR / f"{name}.json"
        try:
            run_lighthouse(url, out_file, desktop=is_desktop, headed=args.headed)
            summary[name] = parse_summary(out_file)
        except Exception as e:
            errors += 1
            summary[name] = {"error": str(e)}

    SUMMARY_FILE.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved: {SUMMARY_FILE}")

    if errors > 0 and not args.allow_fail:
        raise SystemExit(1)


if __name__ == "__main__":
    main()

