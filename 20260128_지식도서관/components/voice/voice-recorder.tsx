"use client"

import { useState, useRef, useCallback } from "react"
import { Mic, Square, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface VoiceRecorderProps {
  onTranscript: (text: string) => void
  className?: string
  disabled?: boolean
}

type RecordingState = "idle" | "recording" | "transcribing"

export function VoiceRecorder({
  onTranscript,
  className,
  disabled = false,
}: VoiceRecorderProps) {
  const [state, setState] = useState<RecordingState>("idle")
  const [error, setError] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  const transcribe = useCallback(
    async (blob: Blob) => {
      try {
        // 파일 크기 확인 (25MB 제한)
        const maxSize = 25 * 1024 * 1024
        if (blob.size > maxSize) {
          setError("녹음 파일이 너무 큽니다. (최대 25MB)")
          setState("idle")
          return
        }

        const formData = new FormData()
        formData.append("audio", blob, "recording.webm")

        const response = await fetch("/api/voice/transcribe", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "변환에 실패했습니다.")
        }

        const data = await response.json()

        if (data.text) {
          onTranscript(data.text)
        } else {
          setError("음성을 인식하지 못했습니다. 다시 시도해주세요.")
        }
      } catch (err) {
        console.error("음성 변환 실패:", err)
        setError(err instanceof Error ? err.message : "변환에 실패했습니다.")
      } finally {
        setState("idle")
      }
    },
    [onTranscript]
  )

  const startRecording = useCallback(async () => {
    try {
      setError(null)

      // 마이크 권한 요청
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      // MediaRecorder 생성
      // webm/opus가 지원되지 않으면 다른 형식 시도
      let mimeType = "audio/webm;codecs=opus"
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/webm"
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = "audio/mp4"
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = "" // 브라우저 기본값 사용
          }
        }
      }

      const mediaRecorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      )
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        // 스트림 정리
        streamRef.current?.getTracks().forEach((track) => track.stop())
        streamRef.current = null

        // Blob 생성
        const blob = new Blob(chunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        })

        // 변환 시작
        await transcribe(blob)
      }

      mediaRecorder.start()
      setState("recording")
    } catch (err) {
      console.error("녹음 시작 실패:", err)
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          setError("마이크 권한이 필요합니다. 브라우저 설정을 확인해주세요.")
        } else if (err.name === "NotFoundError") {
          setError("마이크를 찾을 수 없습니다.")
        } else {
          setError(`녹음을 시작할 수 없습니다: ${err.message}`)
        }
      }
      setState("idle")
    }
  }, [transcribe])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && state === "recording") {
      mediaRecorderRef.current.stop()
      setState("transcribing")
    }
  }, [state])

  const handleClick = () => {
    if (state === "idle") {
      startRecording()
    } else if (state === "recording") {
      stopRecording()
    }
  }

  const getButtonContent = () => {
    switch (state) {
      case "recording":
        return (
          <>
            <Square className="h-4 w-4 fill-current" />
            <span className="sr-only">녹음 중지</span>
          </>
        )
      case "transcribing":
        return (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="sr-only">변환 중</span>
          </>
        )
      default:
        return (
          <>
            <Mic className="h-4 w-4" />
            <span className="sr-only">음성 녹음</span>
          </>
        )
    }
  }

  const getButtonVariant = () => {
    switch (state) {
      case "recording":
        return "destructive" as const
      default:
        return "outline" as const
    }
  }

  return (
    <div className={cn("inline-flex flex-col items-center gap-1", className)}>
      <Button
        type="button"
        variant={getButtonVariant()}
        size="icon"
        onClick={handleClick}
        disabled={disabled || state === "transcribing"}
        className={cn(
          "h-8 w-8",
          state === "recording" && "animate-pulse"
        )}
        title={
          state === "idle"
            ? "음성으로 입력"
            : state === "recording"
              ? "녹음 중지"
              : "변환 중..."
        }
      >
        {getButtonContent()}
      </Button>
      {error && (
        <span className="text-xs text-destructive max-w-[150px] text-center">
          {error}
        </span>
      )}
    </div>
  )
}
