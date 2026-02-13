from pathlib import Path
import json
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:5173"
OUT_DIR = Path("playwright-report/ux-review-seeded")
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
        {
            "id": "sup-3",
            "name": "세림피팅",
            "contactPerson": "이수민",
            "phone": "010-4444-5555",
            "email": "fit@serim.co.kr",
            "address": "창원시 성산구",
            "registrationNumber": "303-33-33333",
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
            "note": "주요 배관 라인",
            "defaultSupplierId": "sup-1",
        },
        {
            "id": "mat-2",
            "name": "탄소강관",
            "spec": "50A SCH80",
            "category": "파이프",
            "quantity": 8,
            "unit": "EA",
            "minStockLevel": 10,
            "maxStockLevel": 80,
            "location": "A-02",
            "defaultSupplierId": "sup-1",
        },
        {
            "id": "mat-3",
            "name": "엘보",
            "spec": "90D 100A",
            "category": "이음관 (피팅)",
            "quantity": 120,
            "unit": "EA",
            "minStockLevel": 40,
            "maxStockLevel": 200,
            "location": "B-10",
            "defaultSupplierId": "sup-3",
        },
        {
            "id": "mat-4",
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
            "id": "mat-5",
            "name": "플랜지",
            "spec": "WN 100A",
            "category": "플랜지",
            "quantity": 64,
            "unit": "EA",
            "minStockLevel": 20,
            "maxStockLevel": 100,
            "location": "B-01",
            "defaultSupplierId": "sup-3",
        },
        {
            "id": "mat-6",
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
                {"materialId": "mat-4", "quantity": 10, "receivedQuantity": 0},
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
            "items": [
                {"materialId": "mat-3", "quantity": 40, "receivedQuantity": 0},
                {"materialId": "mat-5", "quantity": 20, "receivedQuantity": 0},
            ],
            "note": "피팅/플랜지 보충",
            "status": "PENDING",
            "supplierId": "sup-3",
            "expectedDate": ts(1, 16, 0),
        },
        {
            "id": "tx-order-3",
            "date": ts(14, 10, 0),
            "type": "발주",
            "items": [
                {"materialId": "mat-6", "quantity": 120, "receivedQuantity": 120},
            ],
            "note": "가스켓 일괄 발주",
            "status": "COMPLETED",
            "supplierId": "sup-2",
            "expectedDate": ts(11, 16, 0),
        },
        {
            "id": "tx-order-4",
            "date": ts(6, 14, 0),
            "type": "발주",
            "items": [
                {"materialId": "mat-2", "quantity": 30, "receivedQuantity": 0},
            ],
            "note": "현장 변경으로 취소",
            "status": "CANCELLED",
            "supplierId": "sup-1",
        },
        {
            "id": "tx-in-1",
            "date": ts(8, 15, 20),
            "type": "입고",
            "items": [
                {"materialId": "mat-1", "quantity": 20},
            ],
            "note": "1차 부분 입고",
            "relatedTransactionId": "tx-order-1",
            "supplierId": "sup-1",
            "documentUrl": sample_pdf,
            "metadata": {
                "heatNumbers": ["HN-100A-2401", "HN-100A-2402"],
                "isAIAnalyzed": True,
            },
        },
        {
            "id": "tx-in-2",
            "date": ts(1, 9, 40),
            "type": "입고",
            "items": [
                {"materialId": "mat-5", "quantity": 12},
                {"materialId": "mat-3", "quantity": 15},
            ],
            "note": "현장 긴급 물량",
            "supplierId": "sup-3",
            "documentUrl": sample_pdf,
            "metadata": {
                "heatNumbers": ["FL-100A-8891", "EL-90D-5510"],
            },
        },
        {
            "id": "tx-out-1",
            "date": ts(0, 8, 45),
            "type": "출고",
            "items": [
                {"materialId": "mat-1", "quantity": 10},
                {"materialId": "mat-3", "quantity": 8},
            ],
            "note": "A구역 설치",
            "projectName": "A구역 증설",
        },
        {
            "id": "tx-out-2",
            "date": ts(0, 14, 10),
            "type": "출고",
            "items": [
                {"materialId": "mat-4", "quantity": 1},
            ],
            "note": "시운전 교체",
            "projectName": "시운전",
        },
        {
            "id": "tx-transfer-1",
            "date": ts(0, 16, 0),
            "type": "이동",
            "items": [{"materialId": "mat-6", "quantity": 10}],
            "note": "창고 위치 조정",
            "targetLocation": "D-08",
        },
        {
            "id": "tx-return-1",
            "date": ts(3, 13, 20),
            "type": "반납",
            "items": [{"materialId": "mat-5", "quantity": 4}],
            "note": "잔여분 반납",
            "projectName": "A구역 증설",
        },
    ]

    return {
        "materials": materials,
        "transactions": transactions,
        "suppliers": suppliers,
    }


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


def seed_storage(context, seed):
    seed_json = json.dumps(seed, ensure_ascii=False)
    context.add_init_script(
        f"""
        (() => {{
          const seed = {seed_json};
          localStorage.removeItem('supabaseUrl');
          localStorage.removeItem('supabaseKey');
          localStorage.setItem('mobileRedirectChoice', 'desktop');
          localStorage.setItem('pipeMaster_materials', JSON.stringify(seed.materials));
          localStorage.setItem('pipeMaster_transactions', JSON.stringify(seed.transactions));
          localStorage.setItem('pipeMaster_suppliers', JSON.stringify(seed.suppliers));
        }})();
        """
    )


def set_seed_in_page(page, seed):
    page.evaluate(
        """
        (seed) => {
          const protectedKeys = new Set([
            'pipeMaster_materials',
            'pipeMaster_transactions',
            'pipeMaster_suppliers',
          ]);

          const originalSetItem = localStorage.setItem.bind(localStorage);
          localStorage.setItem = (key, value) => {
            if (protectedKeys.has(key) && value === '[]') return;
            originalSetItem(key, value);
          };

          localStorage.removeItem('supabaseUrl');
          localStorage.removeItem('supabaseKey');
          originalSetItem('mobileRedirectChoice', 'desktop');
          originalSetItem('pipeMaster_materials', JSON.stringify(seed.materials));
          originalSetItem('pipeMaster_transactions', JSON.stringify(seed.transactions));
          originalSetItem('pipeMaster_suppliers', JSON.stringify(seed.suppliers));

          setTimeout(() => {
            localStorage.setItem = originalSetItem;
          }, 5000);
        }
        """,
        seed,
    )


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


def collect_quick_counts(page):
    return page.evaluate(
        """
        () => {
          const text = document.body.innerText || '';
          return {
            hasDataInInventory: text.includes('자재 현황') || text.includes('검색 결과가 없습니다') === false,
            hasOrdersText: text.includes('발주') || text.includes('진행 중'),
            hasHistoryText: text.includes('입출고 이력') || text.includes('이력'),
          };
        }
        """
    )


with sync_playwright() as p:
    seed = build_seed()
    browser = p.chromium.launch(headless=True)

    # Desktop context
    desktop = browser.new_context(viewport={"width": 1440, "height": 900})
    seed_storage(desktop, seed)
    page = desktop.new_page()
    attach_listeners(page, "desktop")

    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(400)
    set_seed_in_page(page, seed)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(400)

    results["desktop"]["meta_viewport"] = page.eval_on_selector(
        "meta[name='viewport']", "el => el.getAttribute('content')"
    )
    results["desktop"]["safe_area_debug"] = collect_safe_area_debug(page)

    desktop_shots = [screenshot(page, "desktop_dashboard_seeded.png")]

    for label, filename in [
        ("자재 현황", "desktop_inventory_seeded.png"),
        ("발주 관리", "desktop_orders_seeded.png"),
        ("입출고 이력", "desktop_history_seeded.png"),
        ("성적서 관리", "desktop_documents_seeded.png"),
        ("물량 현황", "desktop_quantity_seeded.png"),
    ]:
        btn = page.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(300)
            desktop_shots.append(screenshot(page, filename))

    results["desktop"]["screenshots"] = desktop_shots
    results["desktop"]["quick_counts"] = collect_quick_counts(page)

    # Mobile context
    mobile = browser.new_context(
        viewport={"width": 390, "height": 844},
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    )
    seed_storage(mobile, seed)
    mpage = mobile.new_page()
    attach_listeners(mpage, "mobile")

    mpage.goto(f"{BASE_URL}/m", wait_until="domcontentloaded")
    mpage.wait_for_load_state("networkidle")
    mpage.wait_for_timeout(400)
    set_seed_in_page(mpage, seed)
    mpage.reload(wait_until="domcontentloaded")
    mpage.wait_for_load_state("networkidle")
    mpage.wait_for_timeout(400)

    results["mobile"]["meta_viewport"] = mpage.eval_on_selector(
        "meta[name='viewport']", "el => el.getAttribute('content')"
    )
    results["mobile"]["safe_area_debug"] = collect_safe_area_debug(mpage)

    mobile_shots = [screenshot(mpage, "mobile_home_seeded.png")]

    for label, filename in [
        ("재고", "mobile_inventory_seeded.png"),
        ("이력", "mobile_history_seeded.png"),
        ("발주", "mobile_orders_seeded.png"),
    ]:
        btn = mpage.get_by_role("button", name=label)
        if btn.count() > 0:
            btn.first.click()
            mpage.wait_for_load_state("networkidle")
            mpage.wait_for_timeout(300)
            mobile_shots.append(screenshot(mpage, filename))

    nav_buttons = mpage.locator("nav button")
    if nav_buttons.count() >= 3:
        nav_buttons.nth(2).click()
        mpage.wait_for_timeout(300)
        mobile_shots.append(screenshot(mpage, "mobile_scan_seeded.png"))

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
    results["mobile"]["quick_counts"] = collect_quick_counts(mpage)

    desktop.close()
    mobile.close()
    browser.close()

report_path = OUT_DIR / "ux_runtime_report_seeded.json"
report_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Saved: {report_path}")
print(f"Desktop screenshots: {len(results['desktop'].get('screenshots', []))}")
print(f"Mobile screenshots: {len(results['mobile'].get('screenshots', []))}")
print(f"Console errors: {len(results['console_errors'])}")
print(f"Page errors: {len(results['page_errors'])}")
print(f"HTTP >=400: {len(results['http_errors'])}")

