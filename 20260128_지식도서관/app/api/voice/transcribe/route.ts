import { NextRequest, NextResponse } from "next/server"

// POST /api/voice/transcribe - 음성을 텍스트로 변환
export async function POST(request: NextRequest) {
  try {
    // OpenAI API 키 확인
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API 키가 설정되지 않았습니다." },
        { status: 500 }
      )
    }

    // FormData에서 오디오 파일 추출
    const formData = await request.formData()
    const audioFile = formData.get("audio") as File | null

    if (!audioFile) {
      return NextResponse.json(
        { error: "오디오 파일이 필요합니다." },
        { status: 400 }
      )
    }

    // 파일 크기 확인 (25MB 제한 - Whisper API 제한)
    const maxSize = 25 * 1024 * 1024
    if (audioFile.size > maxSize) {
      return NextResponse.json(
        { error: "파일 크기가 25MB를 초과합니다." },
        { status: 400 }
      )
    }

    // OpenAI Whisper API 호출을 위한 FormData 생성
    const whisperFormData = new FormData()
    whisperFormData.append("file", audioFile)
    whisperFormData.append("model", "whisper-1")
    whisperFormData.append("language", "ko") // 한국어 기본 설정
    whisperFormData.append("response_format", "json")

    // Whisper API 호출
    const response = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: whisperFormData,
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("Whisper API error:", response.status, errorData)

      if (response.status === 401) {
        return NextResponse.json(
          { error: "API 인증에 실패했습니다. API 키를 확인해주세요." },
          { status: 401 }
        )
      }

      if (response.status === 429) {
        return NextResponse.json(
          { error: "API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        )
      }

      return NextResponse.json(
        {
          error:
            errorData.error?.message ||
            "음성 변환에 실패했습니다.",
        },
        { status: response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json({
      text: data.text || "",
      success: true,
    })
  } catch (error) {
    console.error("Voice transcribe error:", error)
    return NextResponse.json(
      { error: "음성 변환 중 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
