import { describe, it, expect } from 'vitest';
import { validateMaterial, ValidationResult } from '@/utils/validation';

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
