"use client"

import { useState } from "react"
import { Pin } from "lucide-react"
import { Button } from "./button"
import { cn } from "@/lib/utils"
import { useTogglePin } from "@/hooks/use-pinned"

interface PinButtonProps {
  conceptId: string
  isPinned: boolean
  size?: "sm" | "default"
  className?: string
}

export function PinButton({
  conceptId,
  isPinned,
  size = "sm",
  className,
}: PinButtonProps) {
  const togglePin = useTogglePin()
  const [error, setError] = useState<string | null>(null)

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setError(null)

    try {
      await togglePin.mutateAsync(conceptId)
    } catch (err: any) {
      setError(err.message || "핀 설정에 실패했습니다.")
      // 3초 후 에러 메시지 제거
      setTimeout(() => setError(null), 3000)
    }
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size={size === "sm" ? "icon" : "default"}
        className={cn(
          "h-8 w-8",
          isPinned && "text-primary",
          className
        )}
        onClick={handleClick}
        disabled={togglePin.isPending}
        title={isPinned ? "핀 해제" : "핀 고정 (최대 5개)"}
      >
        {isPinned ? (
          <Pin className="h-4 w-4 fill-current" />
        ) : (
          <Pin className="h-4 w-4" />
        )}
      </Button>
      {error && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 px-2 py-1 text-xs bg-destructive text-destructive-foreground rounded whitespace-nowrap z-50">
          {error}
        </div>
      )}
    </div>
  )
}
