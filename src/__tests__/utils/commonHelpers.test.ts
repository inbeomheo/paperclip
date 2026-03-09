import { describe, it, expect } from 'vitest';
import {
  naturalSort,
  getMaterialName,
  getMaterialSpec,
  getMaterialInfo,
  getSupplierName,
  getStockStatus,
  formatNumber,
  formatPercent,
  splitBySearchTerm,
} from '@/utils/commonHelpers';
import { Material, Supplier, MaterialCategory } from '@/types';

// =====================================
// 테스트용 헬퍼 데이터
// =====================================

const makeMaterial = (overrides: Partial<Material> = {}): Material => ({
  id: 'mat-1',
  name: '배관 A',
  spec: '100A',
  category: MaterialCategory.PIPE,
  quantity: 50,
  unit: 'EA',
  minStockLevel: 10,
  maxStockLevel: 100,
  ...overrides,
});

const makeSupplier = (overrides: Partial<Supplier> = {}): Supplier => ({
  id: 'sup-1',
  name: '(주)한국배관',
  contactPerson: '김철수',
  phone: '010-1234-5678',
  email: 'test@example.com',
  address: '서울시 강남구',
  registrationNumber: '123-45-67890',
  ...overrides,
});

const materials: Material[] = [
  makeMaterial({ id: 'mat-1', name: '배관 A', spec: '100A', unit: 'EA' }),
  makeMaterial({ id: 'mat-2', name: '밸브 B', spec: '50A', unit: '개' }),
  makeMaterial({ id: 'mat-3', name: '플랜지 C', spec: '200A', unit: 'SET' }),
];

const suppliers: Supplier[] = [
  makeSupplier({ id: 'sup-1', name: '(주)한국배관' }),
  makeSupplier({ id: 'sup-2', name: '대한밸브' }),
];


// =====================================
// naturalSort
// =====================================

describe('naturalSort', () => {
  it('숫자를 자연스럽게 정렬해야 함', () => {
    const items = ['A10', 'A2', 'A1', 'A20'];
    const sorted = [...items].sort(naturalSort);
    expect(sorted).toEqual(['A1', 'A2', 'A10', 'A20']);
  });

  it('한국어를 올바르게 정렬해야 함', () => {
    const items = ['나', '가', '다'];
    const sorted = [...items].sort(naturalSort);
    expect(sorted).toEqual(['가', '나', '다']);
  });

  it('빈 배열을 정렬해도 에러가 없어야 함', () => {
    const items: string[] = [];
    expect(() => [...items].sort(naturalSort)).not.toThrow();
    expect([...items].sort(naturalSort)).toEqual([]);
  });

  it('같은 문자열 비교 시 0을 반환해야 함', () => {
    expect(naturalSort('abc', 'abc')).toBe(0);
  });
});


// =====================================
// getMaterialName
// =====================================

describe('getMaterialName', () => {
  it('존재하는 자재 ID로 자재명을 반환해야 함', () => {
    expect(getMaterialName('mat-1', materials)).toBe('배관 A');
    expect(getMaterialName('mat-2', materials)).toBe('밸브 B');
  });

  it('존재하지 않는 ID일 때 "미등록"을 반환해야 함', () => {
    expect(getMaterialName('nonexistent', materials)).toBe('미등록');
  });

  it('빈 배열에서 조회 시 "미등록"을 반환해야 함', () => {
    expect(getMaterialName('mat-1', [])).toBe('미등록');
  });

  it('빈 문자열 ID일 때 "미등록"을 반환해야 함', () => {
    expect(getMaterialName('', materials)).toBe('미등록');
  });
});


// =====================================
// getMaterialSpec
// =====================================

describe('getMaterialSpec', () => {
  it('존재하는 자재 ID로 규격을 반환해야 함', () => {
    expect(getMaterialSpec('mat-1', materials)).toBe('100A');
    expect(getMaterialSpec('mat-3', materials)).toBe('200A');
  });

  it('존재하지 않는 ID일 때 빈 문자열을 반환해야 함', () => {
    expect(getMaterialSpec('nonexistent', materials)).toBe('');
  });

  it('빈 배열에서 조회 시 빈 문자열을 반환해야 함', () => {
    expect(getMaterialSpec('mat-1', [])).toBe('');
  });
});


// =====================================
// getMaterialInfo
// =====================================

describe('getMaterialInfo', () => {
  it('존재하는 자재의 name, spec, unit을 반환해야 함', () => {
    const info = getMaterialInfo('mat-1', materials);
    expect(info).toEqual({ name: '배관 A', spec: '100A', unit: 'EA' });
  });

  it('존재하지 않는 ID일 때 기본값을 반환해야 함', () => {
    const info = getMaterialInfo('nonexistent', materials);
    expect(info).toEqual({ name: '미등록', spec: '', unit: '' });
  });

  it('빈 배열에서 조회 시 기본값을 반환해야 함', () => {
    const info = getMaterialInfo('mat-1', []);
    expect(info).toEqual({ name: '미등록', spec: '', unit: '' });
  });
});


// =====================================
// getSupplierName
// =====================================

describe('getSupplierName', () => {
  it('존재하는 거래처 ID로 거래처명을 반환해야 함', () => {
    expect(getSupplierName('sup-1', suppliers)).toBe('(주)한국배관');
    expect(getSupplierName('sup-2', suppliers)).toBe('대한밸브');
  });

  it('존재하지 않는 ID일 때 null을 반환해야 함', () => {
    expect(getSupplierName('nonexistent', suppliers)).toBeNull();
  });

  it('id가 undefined일 때 null을 반환해야 함', () => {
    expect(getSupplierName(undefined, suppliers)).toBeNull();
  });

  it('id가 빈 문자열일 때 null을 반환해야 함', () => {
    expect(getSupplierName('', suppliers)).toBeNull();
  });

  it('빈 배열에서 조회 시 null을 반환해야 함', () => {
    expect(getSupplierName('sup-1', [])).toBeNull();
  });
});


// =====================================
// getStockStatus
// =====================================

describe('getStockStatus', () => {
  it('재고가 최소 재고 이하일 때 "부족" 상태를 반환해야 함', () => {
    const material = makeMaterial({ quantity: 5, minStockLevel: 10 });
    const result = getStockStatus(material);
    expect(result.label).toBe('부족');
    expect(result.priority).toBe(1);
  });

  it('재고가 최소 재고와 같을 때 "부족" 상태를 반환해야 함', () => {
    const material = makeMaterial({ quantity: 10, minStockLevel: 10 });
    const result = getStockStatus(material);
    expect(result.label).toBe('부족');
    expect(result.priority).toBe(1);
  });

  it('대기 중인 발주가 있을 때 "입고대기" 상태를 반환해야 함', () => {
    const material = makeMaterial({ quantity: 50, minStockLevel: 10 });
    const result = getStockStatus(material, 20);
    expect(result.label).toBe('입고대기');
    expect(result.priority).toBe(2);
  });

  it('부족 상태가 입고대기보다 우선해야 함', () => {
    const material = makeMaterial({ quantity: 5, minStockLevel: 10 });
    const result = getStockStatus(material, 20);
    expect(result.label).toBe('부족');
    expect(result.priority).toBe(1);
  });

  it('재고가 최대 재고 이상일 때 "충분" 상태를 반환해야 함', () => {
    const material = makeMaterial({ quantity: 100, minStockLevel: 10, maxStockLevel: 100 });
    const result = getStockStatus(material);
    expect(result.label).toBe('충분');
    expect(result.priority).toBe(4);
  });

  it('최대 재고를 초과해도 "충분" 상태를 반환해야 함', () => {
    const material = makeMaterial({ quantity: 150, minStockLevel: 10, maxStockLevel: 100 });
    const result = getStockStatus(material);
    expect(result.label).toBe('충분');
    expect(result.priority).toBe(4);
  });

  it('일반적인 상태일 때 "정상"을 반환해야 함', () => {
    const material = makeMaterial({ quantity: 50, minStockLevel: 10, maxStockLevel: 100 });
    const result = getStockStatus(material);
    expect(result.label).toBe('정상');
    expect(result.priority).toBe(3);
  });

  it('minStockLevel이 0이면 부족 판정을 하지 않아야 함', () => {
    const material = makeMaterial({ quantity: 1, minStockLevel: 0, maxStockLevel: 100 });
    const result = getStockStatus(material);
    expect(result.label).toBe('정상');
  });

  it('maxStockLevel이 0이면 충분 판정을 하지 않아야 함', () => {
    const material = makeMaterial({ quantity: 999, minStockLevel: 0, maxStockLevel: 0 });
    const result = getStockStatus(material);
    expect(result.label).toBe('정상');
  });

  it('재고가 0이면 부족 판정을 하지 않아야 함 (quantity > 0 조건)', () => {
    const material = makeMaterial({ quantity: 0, minStockLevel: 10 });
    const result = getStockStatus(material);
    expect(result.label).not.toBe('부족');
  });

  it('pendingQty 기본값은 0이어야 함', () => {
    const material = makeMaterial({ quantity: 50, minStockLevel: 10, maxStockLevel: 100 });
    const result = getStockStatus(material);
    expect(result.label).toBe('정상');
  });

  it('반환된 결과에 color와 bg 속성이 포함되어야 함', () => {
    const material = makeMaterial();
    const result = getStockStatus(material);
    expect(result.color).toBeDefined();
    expect(result.bg).toBeDefined();
    expect(result.color).toContain('text-');
    expect(result.bg).toContain('bg-');
  });
});


// =====================================
// formatNumber
// =====================================

describe('formatNumber', () => {
  it('천 단위 구분자를 추가해야 함', () => {
    expect(formatNumber(1000)).toBe('1,000');
    expect(formatNumber(1234567)).toBe('1,234,567');
  });

  it('1000 미만의 숫자는 그대로 반환해야 함', () => {
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(0)).toBe('0');
  });

  it('음수도 올바르게 포맷해야 함', () => {
    expect(formatNumber(-1234)).toBe('-1,234');
  });

  it('소수점이 있는 숫자를 처리해야 함', () => {
    const result = formatNumber(1234.56);
    expect(result).toContain('1,234');
  });
});


// =====================================
// formatPercent
// =====================================

describe('formatPercent', () => {
  it('퍼센트를 올바르게 계산해야 함', () => {
    expect(formatPercent(50, 100)).toBe('50.0%');
    expect(formatPercent(1, 3)).toBe('33.3%');
  });

  it('total이 0일 때 "0%"를 반환해야 함', () => {
    expect(formatPercent(10, 0)).toBe('0%');
    expect(formatPercent(0, 0)).toBe('0%');
  });

  it('소수점 자릿수를 지정할 수 있어야 함', () => {
    expect(formatPercent(1, 3, 2)).toBe('33.33%');
    expect(formatPercent(1, 3, 0)).toBe('33%');
  });

  it('100%를 올바르게 반환해야 함', () => {
    expect(formatPercent(100, 100)).toBe('100.0%');
  });

  it('0%를 올바르게 반환해야 함', () => {
    expect(formatPercent(0, 100)).toBe('0.0%');
  });
});


// =====================================
// splitBySearchTerm
// =====================================

describe('splitBySearchTerm', () => {
  it('검색어가 포함된 텍스트를 분할해야 함', () => {
    const result = splitBySearchTerm('Hello World', 'World');
    const matchParts = result.filter(p => p.match);
    const nonMatchParts = result.filter(p => !p.match && p.text !== '');
    expect(matchParts).toHaveLength(1);
    expect(matchParts[0].text).toBe('World');
    expect(nonMatchParts[0].text).toBe('Hello ');
  });

  it('대소문자를 구분하지 않아야 함', () => {
    const result = splitBySearchTerm('Hello World', 'world');
    const matchParts = result.filter(p => p.match);
    expect(matchParts).toHaveLength(1);
    expect(matchParts[0].text).toBe('World');
  });

  it('검색어가 빈 문자열일 때 원본 텍스트를 그대로 반환해야 함', () => {
    const result = splitBySearchTerm('Hello World', '');
    expect(result).toEqual([{ text: 'Hello World', match: false }]);
  });

  it('검색어가 공백만 있을 때 원본 텍스트를 그대로 반환해야 함', () => {
    const result = splitBySearchTerm('Hello World', '   ');
    expect(result).toEqual([{ text: 'Hello World', match: false }]);
  });

  it('검색어가 여러 번 나타날 때 모두 분할해야 함', () => {
    const result = splitBySearchTerm('abcabc', 'abc');
    const matchCount = result.filter(p => p.match).length;
    expect(matchCount).toBe(2);
  });

  it('검색어가 텍스트에 없을 때 match가 false인 단일 항목이어야 함', () => {
    const result = splitBySearchTerm('Hello', 'xyz');
    expect(result).toEqual([{ text: 'Hello', match: false }]);
  });

  it('정규식 특수문자가 포함된 검색어를 이스케이프해야 함', () => {
    const result = splitBySearchTerm('price: $100', '$100');
    const matchParts = result.filter(p => p.match);
    expect(matchParts).toHaveLength(1);
    expect(matchParts[0].text).toBe('$100');
  });

  it('한국어 검색어를 올바르게 처리해야 함', () => {
    const result = splitBySearchTerm('배관 A 100A', '배관');
    const matchParts = result.filter(p => p.match);
    expect(matchParts).toHaveLength(1);
    expect(matchParts[0].text).toBe('배관');
  });
});
