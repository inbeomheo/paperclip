import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";

describe("DailyLog API", () => {
  const testDate = "2026-01-31";
  const testDate2 = "2026-01-30";

  beforeEach(async () => {
    // 테스트 데이터 정리
    await prisma.dailyLog.deleteMany({
      where: {
        logDate: {
          in: [new Date(testDate), new Date(testDate2)],
        },
      },
    });
  });

  describe("POST /api/daily-logs (upsert)", () => {
    it("새로운 일간 로그를 생성한다", async () => {
      const response = await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
          conceptsReviewed: 10,
          relationsCreated: 3,
          notes: "테스트 노트",
        }),
      });

      expect(response.status).toBe(200);
      const log = await response.json();
      expect(log.conceptsCreated).toBe(5);
      expect(log.conceptsReviewed).toBe(10);
      expect(log.relationsCreated).toBe(3);
      expect(log.notes).toBe("테스트 노트");
    });

    it("기존 일간 로그를 업데이트한다 (upsert)", async () => {
      // 먼저 생성
      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
        }),
      });

      // 업데이트
      const response = await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 10,
          notes: "업데이트된 노트",
        }),
      });

      expect(response.status).toBe(200);
      const log = await response.json();
      expect(log.conceptsCreated).toBe(10);
      expect(log.notes).toBe("업데이트된 노트");
    });
  });

  describe("GET /api/daily-logs/[date]", () => {
    it("날짜로 일간 로그를 조회한다", async () => {
      // 먼저 생성
      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
        }),
      });

      const response = await fetch(`http://localhost:3000/api/daily-logs/${testDate}`);
      expect(response.status).toBe(200);
      const log = await response.json();
      expect(log.conceptsCreated).toBe(5);
    });

    it("존재하지 않는 날짜는 404를 반환한다", async () => {
      const response = await fetch("http://localhost:3000/api/daily-logs/2026-01-01");
      expect(response.status).toBe(404);
    });
  });

  describe("GET /api/daily-logs?startDate=...&endDate=...", () => {
    it("기간으로 일간 로그 목록을 조회한다", async () => {
      // 두 개의 로그 생성
      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
        }),
      });

      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate2,
          conceptsCreated: 3,
        }),
      });

      const response = await fetch(
        `http://localhost:3000/api/daily-logs?startDate=${testDate2}&endDate=${testDate}`
      );
      expect(response.status).toBe(200);
      const logs = await response.json();
      expect(logs.length).toBe(2);
      expect(logs[0].logDate).toBe(testDate2);
      expect(logs[1].logDate).toBe(testDate);
    });
  });

  describe("PUT /api/daily-logs/[date]", () => {
    it("일간 로그를 업데이트한다", async () => {
      // 먼저 생성
      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
        }),
      });

      const response = await fetch(`http://localhost:3000/api/daily-logs/${testDate}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conceptsCreated: 10,
          notes: "업데이트됨",
        }),
      });

      expect(response.status).toBe(200);
      const log = await response.json();
      expect(log.conceptsCreated).toBe(10);
      expect(log.notes).toBe("업데이트됨");
    });
  });

  describe("DELETE /api/daily-logs/[date]", () => {
    it("일간 로그를 삭제한다", async () => {
      // 먼저 생성
      await fetch("http://localhost:3000/api/daily-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: testDate,
          conceptsCreated: 5,
        }),
      });

      const response = await fetch(`http://localhost:3000/api/daily-logs/${testDate}`, {
        method: "DELETE",
      });

      expect(response.status).toBe(200);

      // 삭제 확인
      const getResponse = await fetch(`http://localhost:3000/api/daily-logs/${testDate}`);
      expect(getResponse.status).toBe(404);
    });
  });

  describe("POST /api/daily-logs/[date]/increment", () => {
    it("필드 값을 증가시킨다", async () => {
      // increment API는 로그가 없으면 자동 생성
      const response = await fetch(
        `http://localhost:3000/api/daily-logs/${testDate}/increment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            field: "conceptsCreated",
          }),
        }
      );

      expect(response.status).toBe(200);
      const log = await response.json();
      expect(log.conceptsCreated).toBe(1);

      // 한 번 더 증가
      const response2 = await fetch(
        `http://localhost:3000/api/daily-logs/${testDate}/increment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            field: "conceptsCreated",
          }),
        }
      );

      const log2 = await response2.json();
      expect(log2.conceptsCreated).toBe(2);
    });

    it("유효하지 않은 필드는 400을 반환한다", async () => {
      const response = await fetch(
        `http://localhost:3000/api/daily-logs/${testDate}/increment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            field: "invalidField",
          }),
        }
      );

      expect(response.status).toBe(400);
    });
  });
});
