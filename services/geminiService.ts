
import { GoogleGenAI, Type } from "@google/genai";
import { PDFDocument } from 'pdf-lib';
import { logger } from '../utils/logger';

const STORAGE_KEY = 'gemini_api_key';

/**
 * API 키 로드 우선순위:
 * 1. Vite 환경변수 (빌드 시 주입, 가장 안전)
 * 2. sessionStorage (탭 닫으면 사라짐)
 * 3. localStorage (레거시 호환 — 마이그레이션 후 삭제)
 */
const getApiKey = () => {
  // 1순위: 환경변수
  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (envKey) return envKey as string;

  // 2순위: sessionStorage
  const sessionKey = sessionStorage.getItem(STORAGE_KEY);
  if (sessionKey) return sessionKey;

  // 3순위: localStorage (레거시) — 발견 시 sessionStorage로 이동
  const legacyKey = localStorage.getItem(STORAGE_KEY);
  if (legacyKey) {
    sessionStorage.setItem(STORAGE_KEY, legacyKey);
    localStorage.removeItem(STORAGE_KEY);
    return legacyKey;
  }

  return null;
};

const CHUNK_SIZE_PAGES = 3; // 한 번에 분석할 최대 페이지 수
const LARGE_FILE_THRESHOLD = 3 * 1024 * 1024; // 3MB 이상이면 분할 시도

export const analyzeTestReport = async (fileData: string, mimeType: string) => {
  const apiKey = getApiKey();
  
  if (!apiKey) {
    throw new Error("API_KEY_MISSING");
  }

  // PDF이고 용량이 크면 분할 처리 로직 실행
  if (mimeType === 'application/pdf' && fileData.length > LARGE_FILE_THRESHOLD) {
      try {
          logger.log("Large PDF detected, attempting to split...");
          return await analyzeLargePdf(fileData, apiKey);
      } catch (e) {
          console.warn("Splitting failed, falling back to single request", e);
          // 분할 실패 시 단일 요청으로 진행 (Fallback)
      }
  }

  // 기본 단일 요청 로직
  return await analyzeSinglePart(fileData, mimeType, apiKey);
};

// 단일 파트 분석 함수
const analyzeSinglePart = async (fileData: string, mimeType: string, apiKey: string) => {
    const ai = new GoogleGenAI({ apiKey });
    
    // base64 데이터에서 헤더 제거
    const base64Data = fileData.split(',')[1] || fileData;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data,
              },
            },
            {
              text: "Analyze this document (Material Test Report). Extract ALL unique identifiers labeled as 'Heat Number', 'Heat No', 'Lot Number', 'Lot No', 'Charge No', or 'Melt No'. Return strictly in JSON format with a single key 'heatNumbers' containing an array of strings. If multiple numbers are found, include all of them.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            heatNumbers: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of all unique Heat Numbers or Lot Numbers found in the document" 
            },
          },
          required: ["heatNumbers"]
        },
      },
    });

    let text = response.text;
    if (!text) throw new Error("AI_EMPTY_RESPONSE");

    if (text.startsWith("```")) {
        text = text.replace(/^```(json)?\n?/, "").replace(/\n?```$/, "");
    }

    try {
        return JSON.parse(text.trim());
    } catch (parseError) {
        console.error("JSON Parse Error. Raw text:", text);
        throw new Error("AI_PARSE_ERROR");
    }
};

// 대용량 PDF 분할 분석 함수
const analyzeLargePdf = async (fileData: string, apiKey: string) => {
    const base64Data = fileData.split(',')[1] || fileData;
    
    // PDF 로드
    const pdfDoc = await PDFDocument.load(base64Data);
    const pageCount = pdfDoc.getPageCount();
    
    if (pageCount <= 1) {
        return analyzeSinglePart(fileData, 'application/pdf', apiKey);
    }

    const chunkPromises = [];
    
    // 페이지 단위로 분할 (CHUNK_SIZE_PAGES 씩)
    for (let i = 0; i < pageCount; i += CHUNK_SIZE_PAGES) {
        const subDoc = await PDFDocument.create();
        const end = Math.min(i + CHUNK_SIZE_PAGES, pageCount);
        
        // 페이지 복사
        const pages = await subDoc.copyPages(pdfDoc, Array.from({ length: end - i }, (_, idx) => i + idx));
        pages.forEach(p => subDoc.addPage(p));
        
        // Base64로 저장
        const subPdfBase64 = await subDoc.saveAsBase64();
        
        // 병렬 처리를 위해 Promise 배열에 추가
        chunkPromises.push(analyzeSinglePart(subPdfBase64, 'application/pdf', apiKey).catch(e => {
            console.error(`Chunk analysis failed for pages ${i+1}-${end}:`, e);
            return { heatNumbers: [] }; // 실패한 청크는 빈 결과로 처리하여 전체 실패 방지
        }));
    }

    // 모든 청크 병렬 실행
    const results = await Promise.all(chunkPromises);
    
    // 결과 합치기 및 중복 제거
    const allHeatNumbers = new Set<string>();
    results.forEach(res => {
        if (res && res.heatNumbers) {
            res.heatNumbers.forEach((hn: string) => allHeatNumbers.add(hn));
        }
    });

    return { heatNumbers: Array.from(allHeatNumbers) };
};
