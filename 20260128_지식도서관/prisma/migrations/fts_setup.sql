-- FTS5 Full-Text Search Setup for Concepts
-- SQLite FTS5 가상 테이블 및 트리거

-- 1. FTS5 가상 테이블 생성 (이미 존재하면 무시)
CREATE VIRTUAL TABLE IF NOT EXISTS concept_fts USING fts5(
  id UNINDEXED,    -- 검색 대상 아님, 조인용
  title,
  description,
  definitionL5,
  content='Concept',
  content_rowid='rowid'
);

-- 2. DailyNote FTS5 가상 테이블 생성
CREATE VIRTUAL TABLE IF NOT EXISTS daily_fts USING fts5(
  id UNINDEXED,
  curiosity,
  execution,
  feedback,
  insightL5,
  content='DailyNote',
  content_rowid='rowid'
);

-- 3. Concept INSERT 트리거
DROP TRIGGER IF EXISTS concept_fts_insert;
CREATE TRIGGER concept_fts_insert AFTER INSERT ON Concept BEGIN
  INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
  VALUES (NEW.rowid, NEW.id, NEW.title, COALESCE(NEW.description, ''), COALESCE(NEW.definitionL5, ''));
END;

-- 4. Concept UPDATE 트리거
DROP TRIGGER IF EXISTS concept_fts_update;
CREATE TRIGGER concept_fts_update AFTER UPDATE ON Concept BEGIN
  DELETE FROM concept_fts WHERE rowid = OLD.rowid;
  INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
  VALUES (NEW.rowid, NEW.id, NEW.title, COALESCE(NEW.description, ''), COALESCE(NEW.definitionL5, ''));
END;

-- 5. Concept DELETE 트리거
DROP TRIGGER IF EXISTS concept_fts_delete;
CREATE TRIGGER concept_fts_delete AFTER DELETE ON Concept BEGIN
  DELETE FROM concept_fts WHERE rowid = OLD.rowid;
END;

-- 6. DailyNote INSERT 트리거
DROP TRIGGER IF EXISTS daily_fts_insert;
CREATE TRIGGER daily_fts_insert AFTER INSERT ON DailyNote BEGIN
  INSERT INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
  VALUES (NEW.rowid, NEW.id, COALESCE(NEW.curiosity, ''), COALESCE(NEW.execution, ''), COALESCE(NEW.feedback, ''), COALESCE(NEW.insightL5, ''));
END;

-- 7. DailyNote UPDATE 트리거
DROP TRIGGER IF EXISTS daily_fts_update;
CREATE TRIGGER daily_fts_update AFTER UPDATE ON DailyNote BEGIN
  DELETE FROM daily_fts WHERE rowid = OLD.rowid;
  INSERT INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
  VALUES (NEW.rowid, NEW.id, COALESCE(NEW.curiosity, ''), COALESCE(NEW.execution, ''), COALESCE(NEW.feedback, ''), COALESCE(NEW.insightL5, ''));
END;

-- 8. DailyNote DELETE 트리거
DROP TRIGGER IF EXISTS daily_fts_delete;
CREATE TRIGGER daily_fts_delete AFTER DELETE ON DailyNote BEGIN
  DELETE FROM daily_fts WHERE rowid = OLD.rowid;
END;

-- 9. 기존 Concept 데이터 인덱싱
INSERT OR IGNORE INTO concept_fts(rowid, id, title, description, definitionL5)
SELECT rowid, id, title, COALESCE(description, ''), COALESCE(definitionL5, '')
FROM Concept;

-- 10. 기존 DailyNote 데이터 인덱싱
INSERT OR IGNORE INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
SELECT rowid, id, COALESCE(curiosity, ''), COALESCE(execution, ''), COALESCE(feedback, ''), COALESCE(insightL5, '')
FROM DailyNote;
