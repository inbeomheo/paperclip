import { NextRequest, NextResponse } from "next/server";
import { openai } from "@/lib/openai";

// POST /api/ai/transcribe - 음성을 텍스트로 변환
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio") as File;

    if (!audioFile) {
      return NextResponse.json(
        { error: "오디오 파일이 필요합니다." },
        { status: 400 }
      );
    }

    // 파일 크기 확인 (25MB 제한)
    if (audioFile.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "파일이 너무 큽니다. (최대 25MB)" },
        { status: 400 }
      );
    }

    // Whisper API 호출
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      language: "ko", // 한국어
      response_format: "verbose_json",
    });

    return NextResponse.json({
      text: transcription.text,
      duration: transcription.duration,
      language: transcription.language,
    });
  } catch (error) {
    console.error("Failed to transcribe:", error);
    return NextResponse.json(
      { error: "음성 변환에 실패했습니다." },
      { status: 500 }
    );
  }
}
