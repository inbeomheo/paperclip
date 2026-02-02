"use client"

import { cn } from '@/lib/utils'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessGrade } from '@/types'

interface WeaknessBadgeProps {
  score: number
  grade: WeaknessGrade
  showScore?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function WeaknessBadge({
  score,
  grade,
  showScore = true,
  size = 'md',
  className
}: WeaknessBadgeProps) {
  const gradeInfo = WEAKNESS_GRADES[grade]

  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium',
        sizeClasses[size],
        className
      )}
      style={{ backgroundColor: gradeInfo.color + '20', color: gradeInfo.color }}
    >
      <span>{gradeInfo.emoji}</span>
      {showScore && <span>{score}점</span>}
    </span>
  )
}
