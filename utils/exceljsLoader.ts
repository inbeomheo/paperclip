type ExcelJSLike = {
  Workbook: new () => any;
};

declare global {
  interface Window {
    ExcelJS?: ExcelJSLike;
  }
}

const PRIMARY_CDN = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
const FALLBACK_CDN = 'https://unpkg.com/exceljs@4.4.0/dist/exceljs.min.js';
const SCRIPT_ID = 'exceljs-cdn-loader';

let loadPromise: Promise<ExcelJSLike> | null = null;

const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.ExcelJS) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    // TODO: 프로덕션 배포 시 SRI(Subresource Integrity) 해시를 추가해야 합니다.
    // 예: script.integrity = 'sha384-...';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
};

export const getExcelJS = async (): Promise<ExcelJSLike> => {
  if (window.ExcelJS) return window.ExcelJS;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      try {
        await loadScript(PRIMARY_CDN);
      } catch {
        // 실패한 스크립트 요소를 DOM에서 제거하여 fallback이 새 요소를 생성할 수 있도록 함
        const failedScript = document.getElementById(SCRIPT_ID);
        if (failedScript) {
          failedScript.remove();
        }
        await loadScript(FALLBACK_CDN);
      }

      if (!window.ExcelJS) {
        throw new Error('ExcelJS is not available after CDN load');
      }
      return window.ExcelJS;
    } catch (e) {
      // 실패 시 loadPromise를 초기화하여 다음 호출에서 재시도 가능하게 함
      loadPromise = null;
      throw e;
    }
  })();

  return loadPromise;
};

