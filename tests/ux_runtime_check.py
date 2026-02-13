from pathlib import Path
import json
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:5173"
OUT_DIR = Path("playwright-report/ux-review")
OUT_DIR.mkdir(parents=True, exist_ok=True)

results = {
    "desktop": {},
    "mobile": {},
    "console_errors": [],
    "page_errors": [],
    "http_errors": [],
}

def attach_listeners(page, scope):
    def on_console(msg):
        if msg.type == "error":
            results["console_errors"].append({"scope": scope, "text": msg.text})

    def on_page_error(err):
        results["page_errors"].append({"scope": scope, "text": str(err)})

    def on_response(resp):
        if resp.status >= 400:
            results["http_errors"].append({
                "scope": scope,
                "status": resp.status,
                "url": resp.url,
            })

    page.on("console", on_console)
    page.on("pageerror", on_page_error)
    page.on("response", on_response)


def collect_safe_area_debug(page):
    return page.evaluate(
        """
        () => {
          const nodes = Array.from(document.querySelectorAll('.safe-area-top, .safe-area-bottom, .pb-safe'));
          return nodes.map((el) => {
            const st = getComputedStyle(el);
            return {
              className: el.className,
              paddingTop: st.paddingTop,
              paddingBottom: st.paddingBottom,
            };
          });
        }
        """
    )


def screenshot(page, name):
    path = OUT_DIR / name
    page.screenshot(path=str(path), full_page=True)
    return str(path)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)

    # Desktop checks
    desktop = browser.new_context(viewport={"width": 1440, "height": 900})
    page = desktop.new_page()
    attach_listeners(page, "desktop")

    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_load_state("networkidle")

    results["desktop"]["meta_viewport"] = page.eval_on_selector(
        "meta[name='viewport']", "el => el.getAttribute('content')"
    )
    results["desktop"]["safe_area_debug"] = collect_safe_area_debug(page)

    shots = []
    shots.append(screenshot(page, "desktop_dashboard.png"))

    desktop_tabs = [
        ("자재 현황", "desktop_inventory.png"),
        ("발주 관리", "desktop_orders.png"),
        ("입출고 이력", "desktop_history.png"),
        ("성적서 관리", "desktop_documents.png"),
    ]

    for label, filename in desktop_tabs:
        btn = page.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(250)
            shots.append(screenshot(page, filename))

    results["desktop"]["screenshots"] = shots

    # Mobile checks (/m route)
    mobile = browser.new_context(
        viewport={"width": 390, "height": 844},
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    )
    mpage = mobile.new_page()
    attach_listeners(mpage, "mobile")

    mpage.goto(f"{BASE_URL}/m", wait_until="domcontentloaded")
    mpage.wait_for_load_state("networkidle")

    results["mobile"]["meta_viewport"] = mpage.eval_on_selector(
        "meta[name='viewport']", "el => el.getAttribute('content')"
    )
    results["mobile"]["safe_area_debug"] = collect_safe_area_debug(mpage)

    mobile_shots = []
    mobile_shots.append(screenshot(mpage, "mobile_home.png"))

    # bottom tabs with visible labels
    for label, filename in [
        ("재고", "mobile_inventory.png"),
        ("이력", "mobile_history.png"),
        ("발주", "mobile_orders.png"),
    ]:
        btn = mpage.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            mpage.wait_for_load_state("networkidle")
            mpage.wait_for_timeout(250)
            mobile_shots.append(screenshot(mpage, filename))

    # center scan button (3rd nav button)
    nav_buttons = mpage.locator("nav button")
    if nav_buttons.count() >= 3:
        nav_buttons.nth(2).click()
        mpage.wait_for_timeout(250)
        mobile_shots.append(screenshot(mpage, "mobile_scan.png"))

    # bottom overlap check in mobile main container
    overlap = mpage.evaluate(
        """
        () => {
          const main = document.querySelector('main');
          const nav = document.querySelector('nav');
          if (!main || !nav) return null;

          main.scrollTop = main.scrollHeight;
          const contentChildren = Array.from(main.querySelectorAll(':scope > *'));
          const last = contentChildren.length ? contentChildren[contentChildren.length - 1] : null;

          const navTop = nav.getBoundingClientRect().top;
          const lastBottom = last ? last.getBoundingClientRect().bottom : null;

          return {
            navTop,
            lastBottom,
            obscured: lastBottom !== null ? lastBottom > navTop : null,
          };
        }
        """
    )

    results["mobile"]["bottom_overlap"] = overlap
    results["mobile"]["screenshots"] = mobile_shots

    desktop.close()
    mobile.close()
    browser.close()

report_path = OUT_DIR / "ux_runtime_report.json"
report_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Saved: {report_path}")
print(f"Desktop screenshots: {len(results['desktop'].get('screenshots', []))}")
print(f"Mobile screenshots: {len(results['mobile'].get('screenshots', []))}")
print(f"Console errors: {len(results['console_errors'])}")
print(f"Page errors: {len(results['page_errors'])}")
print(f"HTTP >=400: {len(results['http_errors'])}")
