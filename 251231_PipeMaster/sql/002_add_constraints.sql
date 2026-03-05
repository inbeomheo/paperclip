-- 002_add_constraints.sql
-- PipeMaster DB 스키마 보강: FK 제약, 인덱스, 시스템 필드
-- 기존 DB에서 안전하게 실행 가능한 멱등 마이그레이션 스크립트

-- ============================================================
-- 1. FK 제약 추가 (멱등 + NOT VALID로 기존 데이터 검증 생략)
-- ============================================================

DO $$ BEGIN
  ALTER TABLE materials
    ADD CONSTRAINT fk_materials_default_supplier
    FOREIGN KEY ("defaultSupplierId") REFERENCES suppliers(id) ON DELETE SET NULL NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE transactions
    ADD CONSTRAINT fk_transactions_supplier
    FOREIGN KEY ("supplierId") REFERENCES suppliers(id) ON DELETE SET NULL NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 자기 참조 FK (발주 → 입고 연결)
DO $$ BEGIN
  ALTER TABLE transactions
    ADD CONSTRAINT fk_transactions_related
    FOREIGN KEY ("relatedTransactionId") REFERENCES transactions(id) ON DELETE SET NULL NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- 2. 인덱스 추가
-- ============================================================

-- 거래 조회 성능 개선
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_supplier ON transactions("supplierId");
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_related ON transactions("relatedTransactionId");

-- 자재 조회 성능 개선
CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);
CREATE INDEX IF NOT EXISTS idx_materials_supplier ON materials("defaultSupplierId");

-- 소프트 삭제 부분 인덱스 (활성 데이터만 빠르게 조회)
CREATE INDEX IF NOT EXISTS idx_materials_active ON materials(id) WHERE "deletedAt" IS NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_active ON transactions(id) WHERE "deletedAt" IS NULL;
CREATE INDEX IF NOT EXISTS idx_suppliers_active ON suppliers(id) WHERE "deletedAt" IS NULL;

-- ============================================================
-- 3. 시스템 필드 추가 (created_at, updated_at)
-- ============================================================

ALTER TABLE materials ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE materials ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- ============================================================
-- 4. expectedDate 타입 수정 (text -> date, 안전 변환)
-- ============================================================

-- 유효한 날짜 형식만 변환, 나머지는 NULL 처리
ALTER TABLE transactions
  ALTER COLUMN "expectedDate" TYPE date
  USING CASE
    WHEN "expectedDate" ~ '^\d{4}-\d{2}-\d{2}' THEN "expectedDate"::date
    ELSE NULL
  END;

-- ============================================================
-- 5. updated_at 자동 갱신 트리거 (멱등: DROP IF EXISTS 후 생성)
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_materials_updated_at ON materials;
CREATE TRIGGER trg_materials_updated_at
  BEFORE UPDATE ON materials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
