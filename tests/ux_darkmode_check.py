from pathlib import Path
import json
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:5173"
OUT_DIR = Path("playwright-report/ux-darkmode")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def ts(days_ago: int, hour: int, minute: int = 0) -> str:
    dt = datetime.now() - timedelta(days=days_ago)
    dt = dt.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


def build_seed():
    suppliers = [
        {
            "id": "sup-1",
            "name": "동아파이프",
            "contactPerson": "김현수",
            "phone": "010-1234-1111",
            "email": "sales@donga-pipe.co.kr",
            "address": "부산시 강서구",
            "registrationNumber": "101-11-11111",
        },
        {
            "id": "sup-2",
            "name": "대한밸브상사",
            "contactPerson": "박지훈",
            "phone": "010-2222-3333",
            "email": "office@daehan-valve.kr",
            "address": "울산시 남구",
            "registrationNumber": "202-22-22222",
        },
    ]

    materials = [
        {
            "id": "mat-1",
            "name": "탄소강관",
            "spec": "100A SCH40",
            "category": "파이프",
            "quantity": 42,
            "unit": "EA",
            "minStockLevel": 30,
            "maxStockLevel": 120,
            "location": "A-01",
            "defaultSupplierId": "sup-1",
        },
        {
            "id": "mat-2",
            "name": "게이트밸브",
            "spec": "150A CL150",
            "category": "밸브",
            "quantity": 5,
            "unit": "EA",
            "minStockLevel": 6,
            "maxStockLevel": 20,
            "location": "C-03",
            "defaultSupplierId": "sup-2",
        },
        {
            "id": "mat-3",
            "name": "가스켓",
            "spec": "RF 100A",
            "category": "가스켓",
            "quantity": 180,
            "unit": "EA",
            "minStockLevel": 50,
            "maxStockLevel": 240,
            "location": "D-05",
            "defaultSupplierId": "sup-2",
        },
    ]

    sample_pdf = "data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrPg=="

    transactions = [
        {
            "id": "tx-order-1",
            "date": ts(10, 9, 30),
            "type": "발주",
            "items": [
                {"materialId": "mat-1", "quantity": 80, "receivedQuantity": 20},
                {"materialId": "mat-2", "quantity": 10, "receivedQuantity": 0},
            ],
            "note": "1차 메인 라인 발주",
            "status": "PARTIAL",
            "supplierId": "sup-1",
            "expectedDate": ts(7, 17, 0),
        },
        {
            "id": "tx-order-2",
            "date": ts(2, 11, 0),
            "type": "발주",
            "items": [{"materialId": "mat-3", "quantity": 40, "receivedQuantity": 0}],
            "note": "가스켓 보충",
            "status": "PENDING",
            "supplierId": "sup-2",
            "expectedDate": ts(1, 16, 0),
        },
        {
            "id": "tx-in-1",
            "date": ts(8, 15, 20),
            "type": "입고",
            "items": [{"materialId": "mat-1", "quantity": 20}],
            "note": "1차 부분 입고",
            "relatedTransactionId": "tx-order-1",
            "supplierId": "sup-1",
            "documentUrl": sample_pdf,
            "metadata": {"heatNumbers": ["HN-100A-2401"], "isAIAnalyzed": True},
        },
        {
            "id": "tx-out-1",
            "date": ts(0, 8, 45),
            "type": "출고",
            "items": [{"materialId": "mat-1", "quantity": 10}, {"materialId": "mat-2", "quantity": 1}],
            "note": "A구역 설치",
            "projectName": "A구역 증설",
        },
    ]

    return {"materials": materials, "transactions": transactions, "suppliers": suppliers}


def seed_and_dark(page, seed):
    page.evaluate(
        """
        (seed) => {
          localStorage.removeItem('supabaseUrl');
          localStorage.removeItem('supabaseKey');
          localStorage.setItem('mobileRedirectChoice', 'desktop');
          localStorage.setItem('pipeMaster_materials', JSON.stringify(seed.materials));
          localStorage.setItem('pipeMaster_transactions', JSON.stringify(seed.transactions));
          localStorage.setItem('pipeMaster_suppliers', JSON.stringify(seed.suppliers));
          localStorage.setItem('pipeMaster_theme', 'dark');
        }
        """,
        seed,
    )


def screenshot(page, name):
    path = OUT_DIR / name
    page.screenshot(path=str(path), full_page=True)
    return str(path)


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
            results["http_errors"].append({"scope": scope, "status": resp.status, "url": resp.url})

    page.on("console", on_console)
    page.on("pageerror", on_page_error)
    page.on("response", on_response)


with sync_playwright() as p:
    seed = build_seed()
    browser = p.chromium.launch(headless=True)

    # Desktop
    dctx = browser.new_context(viewport={"width": 1440, "height": 900})
    dpage = dctx.new_page()
    attach_listeners(dpage, "desktop")

    dpage.goto(BASE_URL, wait_until="domcontentloaded")
    dpage.wait_for_load_state("networkidle")
    seed_and_dark(dpage, seed)
    dpage.reload(wait_until="domcontentloaded")
    dpage.wait_for_load_state("networkidle")
    dpage.wait_for_timeout(500)

    # Explicitly click dark toggle if present
    toggle_buttons = dpage.locator("[data-testid='theme-toggle'] button")
    if toggle_buttons.count() >= 3:
        toggle_buttons.nth(2).click()
        dpage.wait_for_timeout(200)

    results["desktop"]["htmlDarkClass"] = dpage.evaluate("() => document.documentElement.classList.contains('dark')")
    results["desktop"]["themeStorage"] = dpage.evaluate("() => localStorage.getItem('pipeMaster_theme')")
    results["desktop"]["bodyBg"] = dpage.evaluate("() => getComputedStyle(document.body).backgroundColor")

    dshots = [screenshot(dpage, "desktop_dashboard_dark.png")]
    for label, filename in [
        ("자재 현황", "desktop_inventory_dark.png"),
        ("발주 관리", "desktop_orders_dark.png"),
        ("입출고 이력", "desktop_history_dark.png"),
        ("성적서 관리", "desktop_documents_dark.png"),
    ]:
        btn = dpage.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            dpage.wait_for_load_state("networkidle")
            dpage.wait_for_timeout(300)
            dshots.append(screenshot(dpage, filename))
    results["desktop"]["screenshots"] = dshots

    # Mobile
    mctx = browser.new_context(
        viewport={"width": 390, "height": 844},
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        color_scheme="dark",
    )
    mpage = mctx.new_page()
    attach_listeners(mpage, "mobile")

    mpage.goto(f"{BASE_URL}/m", wait_until="domcontentloaded")
    mpage.wait_for_load_state("networkidle")
    seed_and_dark(mpage, seed)
    mpage.reload(wait_until="domcontentloaded")
    mpage.wait_for_load_state("networkidle")
    mpage.wait_for_timeout(500)

    results["mobile"]["htmlDarkClass"] = mpage.evaluate("() => document.documentElement.classList.contains('dark')")
    results["mobile"]["themeStorage"] = mpage.evaluate("() => localStorage.getItem('pipeMaster_theme')")
    results["mobile"]["bodyBg"] = mpage.evaluate("() => getComputedStyle(document.body).backgroundColor")
    results["mobile"]["hasDesktopThemeToggle"] = mpage.locator("[data-testid='theme-toggle']").count() > 0

    mshots = [screenshot(mpage, "mobile_home_dark.png")]
    for label, filename in [
        ("재고", "mobile_inventory_dark.png"),
        ("이력", "mobile_history_dark.png"),
        ("발주", "mobile_orders_dark.png"),
    ]:
        btn = mpage.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            mpage.wait_for_load_state("networkidle")
            mpage.wait_for_timeout(300)
            mshots.append(screenshot(mpage, filename))

    nav_buttons = mpage.locator("nav button")
    if nav_buttons.count() >= 3:
        nav_buttons.nth(2).click()
        mpage.wait_for_timeout(300)
        mshots.append(screenshot(mpage, "mobile_scan_dark.png"))

    results["mobile"]["screenshots"] = mshots

    dctx.close()
    mctx.close()
    browser.close()

report_path = OUT_DIR / "darkmode_report.json"
report_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Saved: {report_path}")
print(f"Desktop screenshots: {len(results['desktop'].get('screenshots', []))}")
print(f"Mobile screenshots: {len(results['mobile'].get('screenshots', []))}")
print(f"Console errors: {len(results['console_errors'])}")
print(f"Page errors: {len(results['page_errors'])}")
print(f"HTTP >=400: {len(results['http_errors'])}")
