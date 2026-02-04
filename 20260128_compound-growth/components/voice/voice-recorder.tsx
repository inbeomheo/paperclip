"use client";

import { useState } from "react";
import { Mic, MicOff, Square, Pause, Play, Loader2, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVoiceRecorder } from "@/hooks/use-voice-recorder";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onClose?: () => void;
  className?: string;
}

export function VoiceRecorder({
  onTranscription,
  onClose,
  className,
}: VoiceRecorderProps) {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);

  const {
    isRecording,
    isPaused,
    formattedDuration,
    audioBlob,
    audioUrl,
    error,
    isSupported,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  } = useVoiceRecorder();

  const handleTranscribe = async () => {
    if (!audioBlob) return;

    setIsTranscribing(true);
    setTranscriptionError(null);

    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      const response = await fetch("/api/ai/transcribe", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("변환 실패");
      }

      const data = await response.json();
      onTranscription(data.text);
      resetRecording();
      onClose?.();
    } catch (err) {
      console.error("Transcription failed:", err);
      setTranscriptionError("음성 변환에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsTranscribing(false);
    }
  };

  if (!isSupported) {
    return (
      <div className={cn("p-4 bg-red-50 dark:bg-red-900/20 rounded-lg", className)}>
        <p className="text-sm text-red-600 dark:text-red-400">
          이 브라우저는 음성 녹음을 지원하지 않습니다.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 rounded-lg border border-blue-200 dark:border-blue-800",
        className
      )}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span className="font-medium text-sm">음성 녹음</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>
        )}
      </div>

      {/* 에러 표시 */}
      {(error || transcriptionError) && (
        <div className="mb-4 p-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded text-sm">
          {error || transcriptionError}
        </div>
      )}

      {/* 녹음 중 상태 */}
      {isRecording && (
        <div className="mb-4">
          <div className="flex items-center justify-center gap-3">
            <div
              className={cn(
                "w-3 h-3 rounded-full",
                isPaused ? "bg-yellow-500" : "bg-red-500 animate-pulse"
              )}
            />
            <span className="text-2xl font-mono font-bold text-gray-900 dark:text-gray-100">
              {formattedDuration}
            </span>
          </div>
          <p className="text-center text-xs text-gray-500 mt-1">
            {isPaused ? "일시정지됨" : "녹음 중..."}
          </p>
        </div>
      )}

      {/* 오디오 미리보기 */}
      {audioUrl && !isRecording && (
        <div className="mb-4">
          <audio src={audioUrl} controls className="w-full h-10" />
        </div>
      )}

      {/* 컨트롤 버튼 */}
      <div className="flex items-center justify-center gap-2">
        {!isRecording && !audioBlob && (
          <Button onClick={startRecording} className="gap-2">
            <Mic className="h-4 w-4" />
            녹음 시작
          </Button>
        )}

        {isRecording && (
          <>
            {isPaused ? (
              <Button onClick={resumeRecording} variant="outline" size="sm">
                <Play className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={pauseRecording} variant="outline" size="sm">
                <Pause className="h-4 w-4" />
              </Button>
            )}
            <Button onClick={stopRecording} variant="destructive" size="sm">
              <Square className="h-4 w-4" />
            </Button>
          </>
        )}

        {audioBlob && !isRecording && (
          <>
            <Button onClick={resetRecording} variant="outline" size="sm">
              <MicOff className="h-4 w-4 mr-1" />
              다시 녹음
            </Button>
            <Button
              onClick={handleTranscribe}
              disabled={isTranscribing}
              className="gap-2"
            >
              {isTranscribing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  변환 중...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  텍스트로 변환
                </>
              )}
            </Button>
          </>
        )}
      </div>

      {/* 안내 */}
      {!isRecording && !audioBlob && (
        <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-3">
          마이크 버튼을 누르면 녹음이 시작됩니다
        </p>
      )}
    </div>
  );
}
