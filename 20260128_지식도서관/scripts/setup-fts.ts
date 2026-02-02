/**
 * FTS5 (Full-Text Search) 설정 스크립트
 *
 * 사용법: npm run db:fts
 *
 * 이 스크립트는:
 * 1. SQLite FTS5 가상 테이블 생성
 * 2. INSERT/UPDATE/DELETE 트리거 설정
 * 3. 기존 데이터 인덱싱
 */

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function setupFTS() {
  console.log("FTS5 설정 시작...")

  try {
    // 1. Concept FTS5 가상 테이블 생성
    try {
      await prisma.$executeRawUnsafe(`
        CREATE VIRTUAL TABLE IF NOT EXISTS concept_fts USING fts5(
          id UNINDEXED,
          title,
          description,
          definitionL5,
          content='Concept',
          content_rowid='rowid'
        )
      `)
      console.log("✓ concept_fts 테이블 생성 완료")
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      if (msg.includes("already exists")) {
        console.log("⊘ concept_fts 테이블 이미 존재")
      } else {
        console.error("✗ concept_fts 테이블 생성 실패:", msg)
      }
    }

    // 2. DailyNote FTS5 가상 테이블 생성
    try {
      await prisma.$executeRawUnsafe(`
        CREATE VIRTUAL TABLE IF NOT EXISTS daily_fts USING fts5(
          id UNINDEXED,
          curiosity,
          execution,
          feedback,
          insightL5,
          content='DailyNote',
          content_rowid='rowid'
        )
      `)
      console.log("✓ daily_fts 테이블 생성 완료")
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      if (msg.includes("already exists")) {
        console.log("⊘ daily_fts 테이블 이미 존재")
      } else {
        console.error("✗ daily_fts 테이블 생성 실패:", msg)
      }
    }

    // 3. Concept 트리거들 생성
    const conceptTriggers = [
      {
        name: "concept_fts_insert",
        sql: `
          CREATE TRIGGER concept_fts_insert AFTER INSERT ON Concept BEGIN
            INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
            VALUES (NEW.rowid, NEW.id, NEW.title, COALESCE(NEW.description, ''), COALESCE(NEW.definitionL5, ''));
          END
        `,
      },
      {
        name: "concept_fts_update",
        sql: `
          CREATE TRIGGER concept_fts_update AFTER UPDATE ON Concept BEGIN
            DELETE FROM concept_fts WHERE rowid = OLD.rowid;
            INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
            VALUES (NEW.rowid, NEW.id, NEW.title, COALESCE(NEW.description, ''), COALESCE(NEW.definitionL5, ''));
          END
        `,
      },
      {
        name: "concept_fts_delete",
        sql: `
          CREATE TRIGGER concept_fts_delete AFTER DELETE ON Concept BEGIN
            DELETE FROM concept_fts WHERE rowid = OLD.rowid;
          END
        `,
      },
    ]

    for (const trigger of conceptTriggers) {
      try {
        await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger.name}`)
        await prisma.$executeRawUnsafe(trigger.sql)
        console.log(`✓ ${trigger.name} 트리거 생성 완료`)
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error(`✗ ${trigger.name} 트리거 생성 실패:`, msg)
      }
    }

    // 4. DailyNote 트리거들 생성
    const dailyTriggers = [
      {
        name: "daily_fts_insert",
        sql: `
          CREATE TRIGGER daily_fts_insert AFTER INSERT ON DailyNote BEGIN
            INSERT INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
            VALUES (NEW.rowid, NEW.id, COALESCE(NEW.curiosity, ''), COALESCE(NEW.execution, ''), COALESCE(NEW.feedback, ''), COALESCE(NEW.insightL5, ''));
          END
        `,
      },
      {
        name: "daily_fts_update",
        sql: `
          CREATE TRIGGER daily_fts_update AFTER UPDATE ON DailyNote BEGIN
            DELETE FROM daily_fts WHERE rowid = OLD.rowid;
            INSERT INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
            VALUES (NEW.rowid, NEW.id, COALESCE(NEW.curiosity, ''), COALESCE(NEW.execution, ''), COALESCE(NEW.feedback, ''), COALESCE(NEW.insightL5, ''));
          END
        `,
      },
      {
        name: "daily_fts_delete",
        sql: `
          CREATE TRIGGER daily_fts_delete AFTER DELETE ON DailyNote BEGIN
            DELETE FROM daily_fts WHERE rowid = OLD.rowid;
          END
        `,
      },
    ]

    for (const trigger of dailyTriggers) {
      try {
        await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger.name}`)
        await prisma.$executeRawUnsafe(trigger.sql)
        console.log(`✓ ${trigger.name} 트리거 생성 완료`)
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error(`✗ ${trigger.name} 트리거 생성 실패:`, msg)
      }
    }

    // 5. 기존 데이터 인덱싱 (Concept)
    try {
      // 먼저 기존 데이터 삭제
      await prisma.$executeRawUnsafe(`DELETE FROM concept_fts`)

      // 모든 Concept 데이터 인덱싱
      await prisma.$executeRawUnsafe(`
        INSERT INTO concept_fts(rowid, id, title, description, definitionL5)
        SELECT rowid, id, title, COALESCE(description, ''), COALESCE(definitionL5, '')
        FROM Concept
      `)

      const conceptCount = await prisma.concept.count()
      console.log(`✓ ${conceptCount}개 Concept 데이터 인덱싱 완료`)
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      console.error("✗ Concept 데이터 인덱싱 실패:", msg)
    }

    // 6. 기존 데이터 인덱싱 (DailyNote)
    try {
      // 먼저 기존 데이터 삭제
      await prisma.$executeRawUnsafe(`DELETE FROM daily_fts`)

      // 모든 DailyNote 데이터 인덱싱
      await prisma.$executeRawUnsafe(`
        INSERT INTO daily_fts(rowid, id, curiosity, execution, feedback, insightL5)
        SELECT rowid, id, COALESCE(curiosity, ''), COALESCE(execution, ''), COALESCE(feedback, ''), COALESCE(insightL5, '')
        FROM DailyNote
      `)

      const dailyCount = await prisma.dailyNote.count()
      console.log(`✓ ${dailyCount}개 DailyNote 데이터 인덱싱 완료`)
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      console.error("✗ DailyNote 데이터 인덱싱 실패:", msg)
    }

    console.log("\nFTS5 설정 완료!")

    // 검증: FTS 테이블 확인
    const conceptFtsExists = await checkTableExists("concept_fts")
    const dailyFtsExists = await checkTableExists("daily_fts")

    console.log("\n검증 결과:")
    console.log(`  concept_fts: ${conceptFtsExists ? "✓ 존재" : "✗ 없음"}`)
    console.log(`  daily_fts: ${dailyFtsExists ? "✓ 존재" : "✗ 없음"}`)

    // 테스트 검색
    if (conceptFtsExists) {
      try {
        const testResult = await prisma.$queryRawUnsafe<{ count: number }[]>(
          `SELECT COUNT(*) as count FROM concept_fts`
        )
        console.log(`  concept_fts 레코드 수: ${testResult[0]?.count ?? 0}`)
      } catch {
        console.log("  concept_fts 레코드 수: 확인 불가")
      }
    }

  } catch (error) {
    console.error("FTS5 설정 실패:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

async function checkTableExists(tableName: string): Promise<boolean> {
  try {
    const result = await prisma.$queryRawUnsafe<{ name: string }[]>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name=?`,
      tableName
    )
    return result.length > 0
  } catch {
    return false
  }
}

setupFTS()
