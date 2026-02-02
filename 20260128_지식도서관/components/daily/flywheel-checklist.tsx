"use client"

import { FLYWHEEL_STEPS } from "@/lib/constants"
import type { FlywheelProgress } from "@/types"

interface FlywheelChecklistProps {
  progress: FlywheelProgress
  onChange: (progress: FlywheelProgress) => void
}

export function FlywheelChecklist({
  progress,
  onChange,
}: FlywheelChecklistProps) {
  const completedCount = Object.values(progress).filter(Boolean).length
  const totalCount = FLYWHEEL_STEPS.length
  const percentage = Math.round((completedCount / totalCount) * 100)

  const toggleStep = (key: keyof FlywheelProgress) => {
    onChange({
      ...progress,
      [key]: !progress[key],
    })
  }

  return (
    <div className="space-y-4">
      {/* 진행률 */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">오늘의 플라이휠</span>
          <span className="text-muted-foreground">
            {completedCount}/{totalCount} ({percentage}%)
          </span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* 체크리스트 */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {FLYWHEEL_STEPS.map((step) => {
          const isChecked = progress[step.key as keyof FlywheelProgress]
          return (
            <button
              key={step.key}
              onClick={() => toggleStep(step.key as keyof FlywheelProgress)}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all text-left ${
                isChecked
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <span className="text-2xl">{step.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{step.label}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {step.description}
                </p>
              </div>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  isChecked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground"
                }`}
              >
                {isChecked && (
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
