import { NextResponse } from "next/server"
import { testConnection, getDeckNames, getDeckStats } from "@/lib/anki-connect"

export const dynamic = "force-dynamic"

// GET /api/anki/test - AnkiConnect 연결 테스트
export async function GET() {
  try {
    const isConnected = await testConnection()

    if (!isConnected) {
      return NextResponse.json({
        connected: false,
        message: "Anki에 연결할 수 없습니다. Anki 데스크탑이 실행 중이고 AnkiConnect 플러그인(코드: 2055492159)이 설치되어 있는지 확인하세요.",
      })
    }

    // 연결 성공 시 덱 목록과 통계 조회
    const deckNames = await getDeckNames()
    const targetDeck = "복리성장::개념"
    const hasTargetDeck = deckNames.includes(targetDeck)

    let deckStats = null
    if (hasTargetDeck) {
      deckStats = await getDeckStats(targetDeck)
    }

    return NextResponse.json({
      connected: true,
      message: "Anki에 연결되었습니다.",
      decks: deckNames,
      targetDeck: {
        name: targetDeck,
        exists: hasTargetDeck,
        stats: deckStats,
      },
    })
  } catch (error) {
    console.error("Anki connection test failed:", error)

    return NextResponse.json({
      connected: false,
      message: error instanceof Error ? error.message : "연결 테스트 실패",
    })
  }
}
