export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/** 필드 최대 길이 제한 */
export const FIELD_LIMITS = {
  MATERIAL_NAME: 100,
  MATERIAL_SPEC: 200,
  MATERIAL_UNIT: 20,
  SUPPLIER_NAME: 100,
  /** 수량/재고 최대값 (1억) */
  MAX_QUANTITY: 100_000_000,
  /** 가격 최대값 (100억) */
  MAX_PRICE: 10_000_000_000,
  /** 첨부 파일 최대 크기 (80MB) */
  MAX_FILE_SIZE: 80 * 1024 * 1024,
} as const;

/** 허용 파일 MIME 타입 */
export const ALLOWED_FILE_TYPES = {
  /** 이미지 + PDF (일반 첨부) */
  ATTACHMENT: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'] as readonly string[],
  /** PDF 전용 (성적서 등) */
  PDF_ONLY: ['application/pdf'] as readonly string[],
} as const;

export const validateMaterial = (data: { name?: string; spec?: string; unit?: string }): ValidationResult => {
  const errors: string[] = [];
  if (!data.name?.trim()) errors.push('자재명은 필수입니다');
  else if (data.name.trim().length > FIELD_LIMITS.MATERIAL_NAME) errors.push(`자재명은 ${FIELD_LIMITS.MATERIAL_NAME}자 이내로 입력해주세요`);
  if (!data.spec?.trim()) errors.push('규격은 필수입니다');
  else if (data.spec.trim().length > FIELD_LIMITS.MATERIAL_SPEC) errors.push(`규격은 ${FIELD_LIMITS.MATERIAL_SPEC}자 이내로 입력해주세요`);
  if (!data.unit?.trim()) errors.push('단위는 필수입니다');
  else if (data.unit.trim().length > FIELD_LIMITS.MATERIAL_UNIT) errors.push(`단위는 ${FIELD_LIMITS.MATERIAL_UNIT}자 이내로 입력해주세요`);
  return { isValid: errors.length === 0, errors };
};

/**
 * 수량/재고 숫자 필드 검증
 * @param value 검증할 값
 * @param fieldName 필드 표시명 (에러 메시지용)
 * @param options 추가 옵션
 */
export const validateQuantity = (
  value: number,
  fieldName: string,
  options: { allowZero?: boolean; max?: number } = {}
): ValidationResult => {
  const errors: string[] = [];
  const { allowZero = true, max = FIELD_LIMITS.MAX_QUANTITY } = options;

  if (!Number.isFinite(value)) {
    errors.push(`${fieldName}은(는) 유효한 숫자여야 합니다`);
  } else {
    if (value < 0) errors.push(`${fieldName}은(는) 0 이상이어야 합니다`);
    if (!allowZero && value === 0) errors.push(`${fieldName}은(는) 1 이상이어야 합니다`);
    if (value > max) errors.push(`${fieldName}은(는) ${max.toLocaleString()} 이하여야 합니다`);
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * 이메일 형식 검증 (선택 필드 — 빈 값 허용)
 */
export const validateEmail = (email: string): ValidationResult => {
  const errors: string[] = [];
  const trimmed = email.trim();

  if (trimmed.length > 0) {
    // RFC 5322 간소화 패턴
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      errors.push('이메일 형식이 올바르지 않습니다');
    }
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * 거래처명 검증
 */
export const validateSupplierName = (name: string): ValidationResult => {
  const errors: string[] = [];
  if (!name.trim()) {
    errors.push('거래처명은 필수입니다');
  } else if (name.trim().length > FIELD_LIMITS.SUPPLIER_NAME) {
    errors.push(`거래처명은 ${FIELD_LIMITS.SUPPLIER_NAME}자 이내로 입력해주세요`);
  }
  return { isValid: errors.length === 0, errors };
};

/**
 * 파일 업로드 검증 (MIME 타입 + 크기)
 * @param file 검증할 File 객체
 * @param allowedTypes 허용할 MIME 타입 배열
 * @param maxSize 최대 파일 크기 (bytes)
 */
export const validateFile = (
  file: File,
  allowedTypes: readonly string[] = ALLOWED_FILE_TYPES.ATTACHMENT,
  maxSize: number = FIELD_LIMITS.MAX_FILE_SIZE,
): ValidationResult => {
  const errors: string[] = [];

  // MIME 타입 검증 — image/* 패턴 지원
  const isAllowed = allowedTypes.some(type => {
    if (type.endsWith('/*')) {
      return file.type.startsWith(type.replace('/*', '/'));
    }
    return file.type === type;
  });
  if (!isAllowed) {
    const readable = allowedTypes.map(t => t.split('/')[1]).join(', ');
    errors.push(`허용되지 않는 파일 형식입니다 (허용: ${readable})`);
  }

  if (file.size > maxSize) {
    const maxMB = Math.round(maxSize / (1024 * 1024));
    errors.push(`파일 크기가 ${maxMB}MB를 초과합니다`);
  }

  if (file.size === 0) {
    errors.push('빈 파일은 업로드할 수 없습니다');
  }

  return { isValid: errors.length === 0, errors };
};
