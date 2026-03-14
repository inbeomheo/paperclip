import { describe, it, expect } from 'vitest';
import {
  validateMaterial,
  validateQuantity,
  validateEmail,
  validateSupplierName,
  validateFile,
  FIELD_LIMITS,
  ALLOWED_FILE_TYPES,
  ValidationResult,
} from '@/utils/validation';

describe('validateMaterial', () => {
  describe('유효한 데이터', () => {
    it('모든 필수 필드가 있으면 유효해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '100A', unit: 'EA' });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('공백이 포함된 유효한 값도 통과해야 함', () => {
      const result = validateMaterial({ name: ' 배관 A ', spec: ' 100A ', unit: ' EA ' });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('누락 필드', () => {
    it('name이 없으면 에러를 포함해야 함', () => {
      const result = validateMaterial({ spec: '100A', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('자재명은 필수입니다');
    });

    it('spec이 없으면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('규격은 필수입니다');
    });

    it('unit이 없으면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '100A' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('단위는 필수입니다');
    });

    it('모든 필드가 없으면 3개의 에러를 포함해야 함', () => {
      const result = validateMaterial({});
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(3);
      expect(result.errors).toContain('자재명은 필수입니다');
      expect(result.errors).toContain('규격은 필수입니다');
      expect(result.errors).toContain('단위는 필수입니다');
    });
  });

  describe('빈 문자열', () => {
    it('name이 빈 문자열이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '', spec: '100A', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('자재명은 필수입니다');
    });

    it('spec이 빈 문자열이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('규격은 필수입니다');
    });

    it('unit이 빈 문자열이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '100A', unit: '' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('단위는 필수입니다');
    });
  });

  describe('공백만 있는 문자열', () => {
    it('name이 공백만이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '   ', spec: '100A', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('자재명은 필수입니다');
    });

    it('spec이 공백만이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '   ', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('규격은 필수입니다');
    });

    it('unit이 공백만이면 에러를 포함해야 함', () => {
      const result = validateMaterial({ name: '배관 A', spec: '100A', unit: '   ' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('단위는 필수입니다');
    });
  });

  describe('길이 제한', () => {
    it('자재명이 100자를 초과하면 에러', () => {
      const longName = 'A'.repeat(FIELD_LIMITS.MATERIAL_NAME + 1);
      const result = validateMaterial({ name: longName, spec: '100A', unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('100자');
    });

    it('규격이 200자를 초과하면 에러', () => {
      const longSpec = 'B'.repeat(FIELD_LIMITS.MATERIAL_SPEC + 1);
      const result = validateMaterial({ name: '배관', spec: longSpec, unit: 'EA' });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('200자');
    });

    it('단위가 20자를 초과하면 에러', () => {
      const longUnit = 'C'.repeat(FIELD_LIMITS.MATERIAL_UNIT + 1);
      const result = validateMaterial({ name: '배관', spec: '100A', unit: longUnit });
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('20자');
    });

    it('최대 길이 이내면 통과', () => {
      const result = validateMaterial({
        name: 'A'.repeat(FIELD_LIMITS.MATERIAL_NAME),
        spec: 'B'.repeat(FIELD_LIMITS.MATERIAL_SPEC),
        unit: 'C'.repeat(FIELD_LIMITS.MATERIAL_UNIT),
      });
      expect(result.isValid).toBe(true);
    });
  });

  describe('반환 타입', () => {
    it('ValidationResult 형태를 반환해야 함', () => {
      const result: ValidationResult = validateMaterial({ name: '배관', spec: '100A', unit: 'EA' });
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('errors');
      expect(typeof result.isValid).toBe('boolean');
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });
});

describe('validateQuantity', () => {
  it('유효한 양수는 통과', () => {
    const result = validateQuantity(50, '수량');
    expect(result.isValid).toBe(true);
  });

  it('0은 기본적으로 허용', () => {
    const result = validateQuantity(0, '수량');
    expect(result.isValid).toBe(true);
  });

  it('allowZero: false일 때 0은 에러', () => {
    const result = validateQuantity(0, '수량', { allowZero: false });
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('1 이상');
  });

  it('음수는 에러', () => {
    const result = validateQuantity(-5, '재고');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('0 이상');
  });

  it('최대값 초과 시 에러', () => {
    const result = validateQuantity(FIELD_LIMITS.MAX_QUANTITY + 1, '수량');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('이하');
  });

  it('NaN은 에러', () => {
    const result = validateQuantity(NaN, '수량');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('유효한 숫자');
  });

  it('Infinity는 에러', () => {
    const result = validateQuantity(Infinity, '수량');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('유효한 숫자');
  });

  it('커스텀 max 적용', () => {
    const result = validateQuantity(101, '수량', { max: 100 });
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('100');
  });
});

describe('validateEmail', () => {
  it('빈 문자열은 허용 (선택 필드)', () => {
    const result = validateEmail('');
    expect(result.isValid).toBe(true);
  });

  it('공백만 있는 문자열은 허용', () => {
    const result = validateEmail('   ');
    expect(result.isValid).toBe(true);
  });

  it('올바른 이메일은 통과', () => {
    expect(validateEmail('user@example.com').isValid).toBe(true);
    expect(validateEmail('test.user@company.co.kr').isValid).toBe(true);
  });

  it('잘못된 이메일은 에러', () => {
    expect(validateEmail('not-an-email').isValid).toBe(false);
    expect(validateEmail('@no-local.com').isValid).toBe(false);
    expect(validateEmail('no-domain@').isValid).toBe(false);
    expect(validateEmail('no@dot').isValid).toBe(false);
  });
});

describe('validateSupplierName', () => {
  it('유효한 이름은 통과', () => {
    const result = validateSupplierName('(주)파이프마스터');
    expect(result.isValid).toBe(true);
  });

  it('빈 문자열은 에러', () => {
    const result = validateSupplierName('');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('필수');
  });

  it('100자 초과 시 에러', () => {
    const result = validateSupplierName('가'.repeat(101));
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('100자');
  });
});

describe('validateFile', () => {
  const createMockFile = (name: string, type: string, size: number): File => {
    const content = new Uint8Array(size);
    return new File([content], name, { type });
  };

  it('유효한 PDF 파일은 통과', () => {
    const file = createMockFile('test.pdf', 'application/pdf', 1024);
    const result = validateFile(file, ALLOWED_FILE_TYPES.PDF_ONLY);
    expect(result.isValid).toBe(true);
  });

  it('유효한 이미지 파일은 통과', () => {
    const jpeg = createMockFile('photo.jpg', 'image/jpeg', 1024);
    expect(validateFile(jpeg, ALLOWED_FILE_TYPES.ATTACHMENT).isValid).toBe(true);

    const png = createMockFile('photo.png', 'image/png', 1024);
    expect(validateFile(png, ALLOWED_FILE_TYPES.ATTACHMENT).isValid).toBe(true);

    const webp = createMockFile('photo.webp', 'image/webp', 1024);
    expect(validateFile(webp, ALLOWED_FILE_TYPES.ATTACHMENT).isValid).toBe(true);
  });

  it('허용되지 않는 MIME 타입은 에러', () => {
    const exe = createMockFile('virus.exe', 'application/x-msdownload', 1024);
    const result = validateFile(exe, ALLOWED_FILE_TYPES.ATTACHMENT);
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('허용되지 않는');
  });

  it('PDF 전용 모드에서 이미지는 에러', () => {
    const jpeg = createMockFile('photo.jpg', 'image/jpeg', 1024);
    const result = validateFile(jpeg, ALLOWED_FILE_TYPES.PDF_ONLY);
    expect(result.isValid).toBe(false);
  });

  it('파일 크기 초과 시 에러', () => {
    const bigFile = createMockFile('big.pdf', 'application/pdf', FIELD_LIMITS.MAX_FILE_SIZE + 1);
    const result = validateFile(bigFile, ALLOWED_FILE_TYPES.PDF_ONLY);
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('80MB');
  });

  it('빈 파일(0바이트)은 에러', () => {
    const emptyFile = createMockFile('empty.pdf', 'application/pdf', 0);
    const result = validateFile(emptyFile, ALLOWED_FILE_TYPES.PDF_ONLY);
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('빈 파일');
  });

  it('커스텀 maxSize 적용', () => {
    const file = createMockFile('test.pdf', 'application/pdf', 11 * 1024 * 1024);
    const result = validateFile(file, ALLOWED_FILE_TYPES.PDF_ONLY, 10 * 1024 * 1024);
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('10MB');
  });
});
