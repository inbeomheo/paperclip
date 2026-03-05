-- 001_initial_schema.sql
-- PipeMaster 초기 스키마 (기록용)
-- 이 파일은 v2.5 이전의 원본 SETUP_SQL을 그대로 보존합니다.

-- 1. 기존 테이블 정리 (데이터 초기화)
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS suppliers;

-- 2. 자재 (Materials) 테이블 생성
CREATE TABLE materials (
  id text PRIMARY KEY,
  name text NOT NULL,
  spec text,
  category text,
  quantity numeric DEFAULT 0,
  unit text,
  "minStockLevel" numeric DEFAULT 0,
  "maxStockLevel" numeric DEFAULT 0,
  location text,
  note text,
  "defaultSupplierId" text,
  "deletedAt" timestamptz
);

-- 3. 거래처 (Suppliers) 테이블 생성
CREATE TABLE suppliers (
  id text PRIMARY KEY,
  name text NOT NULL,
  "contactPerson" text,
  phone text,
  email text,
  address text,
  "registrationNumber" text,
  "deletedAt" timestamptz
);

-- 4. 입출고 기록 (Transactions) 테이블 생성
CREATE TABLE transactions (
  id text PRIMARY KEY,
  date timestamptz NOT NULL,
  type text NOT NULL,
  items jsonb,
  note text,
  "imageUrl" text,
  "documentUrl" text,
  "projectName" text,
  "targetLocation" text,
  status text,
  "relatedTransactionId" text,
  "supplierId" text,
  "expectedDate" text,
  "metadata" jsonb,
  "deletedAt" timestamptz
);

-- 5. RLS(보안) 정책 설정
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Materials" ON materials FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Suppliers" ON suppliers FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);

-- 6. 스토리지 버킷 생성
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, 5242880, null)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Images" ON storage.objects FOR ALL USING (bucket_id = 'images') WITH CHECK (bucket_id = 'images');

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('backups', 'backups', true, 10485760, ARRAY['application/json'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Backups" ON storage.objects FOR ALL USING (bucket_id = 'backups') WITH CHECK (bucket_id = 'backups');
