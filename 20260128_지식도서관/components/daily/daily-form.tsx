"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { FlywheelChecklist } from "./flywheel-checklist"
import { VoiceRecorder } from "@/components/voice/voice-recorder"
import {
  useDailyNote,
  useSaveDailyNote,
  useGenerateDailyNote,
} from "@/hooks/use-daily"
import { getTodayDateString } from "@/lib/utils"
import type { FlywheelProgress } from "@/types"

const DEFAULT_FLYWHEEL: FlywheelProgress = {
  curiosity: false,
  learning: false,
  building: false,
  sharing: false,
  feedback: false,
  compounding: false,
}

interface DailyFormProps {
  date?: string
}

export function DailyForm({ date }: DailyFormProps) {
  const targetDate = date || getTodayDateString()
  const { data: existingNote, isLoading, isFetched } = useDailyNote(targetDate)
  const saveMutation = useSaveDailyNote()
  const generateMutation = useGenerateDailyNote()

  // 자동 생성 중복 방지
  const hasAttemptedGenerate = useRef(false)

  const [formData, setFormData] = useState({
    curiosity: "",
    execution: "",
    feedback: "",
    insightL5: "",
    flywheelProgress: DEFAULT_FLYWHEEL,
  })

  // 오늘 노트가 없으면 자동 생성
  useEffect(() => {
    if (
      isFetched &&
      !existingNote &&
      !hasAttemptedGenerate.current &&
      !generateMutation.isPending
    ) {
      hasAttemptedGenerate.current = true
      generateMutation.mutate(targetDate)
    }
  }, [isFetched, existingNote, targetDate, generateMutation])

  // 기존 데이터 로드
  useEffect(() => {
    if (existingNote) {
      setFormData({
        curiosity: existingNote.curiosity || "",
        execution: existingNote.execution || "",
        feedback: existingNote.feedback || "",
        insightL5: existingNote.insightL5 || "",
        flywheelProgress:
          (existingNote.flywheelProgress as FlywheelProgress) ||
          DEFAULT_FLYWHEEL,
      })
    }
  }, [existingNote])

  // 자동 생성 성공 시 폼 데이터 업데이트
  useEffect(() => {
    if (generateMutation.data) {
      setFormData({
        curiosity: generateMutation.data.curiosity || "",
        execution: generateMutation.data.execution || "",
        feedback: generateMutation.data.feedback || "",
        insightL5: generateMutation.data.insightL5 || "",
        flywheelProgress:
          (generateMutation.data.flywheelProgress as FlywheelProgress) ||
          DEFAULT_FLYWHEEL,
      })
    }
  }, [generateMutation.data])

  const handleSave = async () => {
    try {
      await saveMutation.mutateAsync({
        date: targetDate,
        ...formData,
      })
    } catch (error) {
      console.error("Failed to save:", error)
    }
  }

  if (isLoading || generateMutation.isPending) {
    return (
      <div className="text-center py-10">
        {generateMutation.isPending
          ? "오늘의 노트를 생성하는 중..."
          : "로딩 중..."}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* 플라이휠 체크리스트 */}
      <div className="p-6 rounded-lg border bg-card">
        <FlywheelChecklist
          progress={formData.flywheelProgress}
          onChange={(progress) =>
            setFormData({ ...formData, flywheelProgress: progress })
          }
        />
      </div>

      {/* 일간 기록 */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="curiosity">🔍 오늘의 호기심</Label>
            <VoiceRecorder
              onTranscript={(text) =>
                setFormData({
                  ...formData,
                  curiosity: formData.curiosity
                    ? `${formData.curiosity}\n${text}`
                    : text,
                })
              }
            />
          </div>
          <Textarea
            id="curiosity"
            value={formData.curiosity}
            onChange={(e) =>
              setFormData({ ...formData, curiosity: e.target.value })
            }
            placeholder="오늘 궁금했던 것은 무엇인가요?"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="execution">🔨 실행한 것</Label>
            <VoiceRecorder
              onTranscript={(text) =>
                setFormData({
                  ...formData,
                  execution: formData.execution
                    ? `${formData.execution}\n${text}`
                    : text,
                })
              }
            />
          </div>
          <Textarea
            id="execution"
            value={formData.execution}
            onChange={(e) =>
              setFormData({ ...formData, execution: e.target.value })
            }
            placeholder="오늘 실제로 만들거나 실행한 것은?"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="feedback">💬 받은 피드백</Label>
            <VoiceRecorder
              onTranscript={(text) =>
                setFormData({
                  ...formData,
                  feedback: formData.feedback
                    ? `${formData.feedback}\n${text}`
                    : text,
                })
              }
            />
          </div>
          <Textarea
            id="feedback"
            value={formData.feedback}
            onChange={(e) =>
              setFormData({ ...formData, feedback: e.target.value })
            }
            placeholder="오늘 받은 피드백이 있나요?"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="insightL5">💡 5살에게 설명할 인사이트</Label>
            <VoiceRecorder
              onTranscript={(text) =>
                setFormData({
                  ...formData,
                  insightL5: formData.insightL5
                    ? `${formData.insightL5}\n${text}`
                    : text,
                })
              }
            />
          </div>
          <Textarea
            id="insightL5"
            value={formData.insightL5}
            onChange={(e) =>
              setFormData({ ...formData, insightL5: e.target.value })
            }
            placeholder="오늘 깨달은 것을 간단히 설명한다면?"
            rows={3}
          />
        </div>
      </div>

      {/* 저장 버튼 */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saveMutation.isPending}
          size="lg"
        >
          {saveMutation.isPending ? "저장 중..." : "저장하기"}
        </Button>
      </div>

      {saveMutation.isSuccess && (
        <p className="text-sm text-green-600 text-center">
          저장되었습니다! ✓
        </p>
      )}
    </div>
  )
}
