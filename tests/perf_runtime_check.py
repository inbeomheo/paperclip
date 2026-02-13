import json
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:5173"
REPORT_DIR = Path("playwright-report/perf")
REPORT_FILE = REPORT_DIR / "perf_runtime_report.json"


def collect_metrics(page, url: str):
    page.add_init_script(
        """
        (() => {
          window.__perfMetrics = { fcp: null, lcp: null, cls: 0 };

          try {
            const paintObserver = new PerformanceObserver((entryList) => {
              for (const entry of entryList.getEntries()) {
                if (entry.name === 'first-contentful-paint') {
                  window.__perfMetrics.fcp = entry.startTime;
                }
              }
            });
            paintObserver.observe({ type: 'paint', buffered: true });
          } catch {}

          try {
            const lcpObserver = new PerformanceObserver((entryList) => {
              const entries = entryList.getEntries();
              const last = entries[entries.length - 1];
              if (last) window.__perfMetrics.lcp = last.startTime;
            });
            lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
          } catch {}

          try {
            const clsObserver = new PerformanceObserver((entryList) => {
              for (const entry of entryList.getEntries()) {
                if (!entry.hadRecentInput) {
                  window.__perfMetrics.cls += entry.value;
                }
              }
            });
            clsObserver.observe({ type: 'layout-shift', buffered: true });
          } catch {}
        })();
        """
    )

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(2500)

    return page.evaluate(
        """
        () => {
          const nav = performance.getEntriesByType('navigation')[0];
          const m = window.__perfMetrics || {};
          return {
            fcp: m.fcp,
            lcp: m.lcp,
            cls: m.cls,
            domContentLoaded: nav ? nav.domContentLoadedEventEnd : null,
            loadEventEnd: nav ? nav.loadEventEnd : null,
            responseStart: nav ? nav.responseStart : null,
            transferSize: nav ? nav.transferSize : null
          };
        }
        """
    )


def main():
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    report = {"desktop": {}, "mobile": {}}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        desktop_context = browser.new_context(viewport={"width": 1536, "height": 864})
        desktop_page = desktop_context.new_page()
        report["desktop"]["dashboard"] = collect_metrics(desktop_page, f"{BASE_URL}/")
        report["desktop"]["inventory"] = collect_metrics(desktop_page, f"{BASE_URL}/inventory")
        desktop_context.close()

        iphone = p.devices["iPhone 12"]
        mobile_context = browser.new_context(**iphone)
        mobile_page = mobile_context.new_page()
        report["mobile"]["home"] = collect_metrics(mobile_page, f"{BASE_URL}/m")
        report["mobile"]["inventory"] = collect_metrics(mobile_page, f"{BASE_URL}/m")
        mobile_context.close()

        browser.close()

    REPORT_FILE.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved: {REPORT_FILE}")


if __name__ == "__main__":
    main()

