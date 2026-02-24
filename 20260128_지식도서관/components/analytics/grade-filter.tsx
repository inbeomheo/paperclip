"use client"

import { Button } from '@/components/ui/button'
import { WEAKNESS_GRADES } from '@/lib/constants'
import type { WeaknessGrade } from '@/types'

interface GradeFilterProps {
  value: WeaknessGrade | 'all'
  onChange: (grade: WeaknessGrade | 'all') => void
  counts: { danger: number; warning: number; good: number }
}

export function GradeFilter({ value, onChange, counts }: GradeFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={value === 'all' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onChange('all')}
      >
        전체 ({counts.danger + counts.warning + counts.good})
      </Button>
      {(Object.keys(WEAKNESS_GRADES) as WeaknessGrade[]).map(grade => (
        <Button
          key={grade}
          variant={value === grade ? 'default' : 'outline'}
          size="sm"
          onClick={() => onChange(grade)}
        >
          {WEAKNESS_GRADES[grade].emoji} {WEAKNESS_GRADES[grade].label} ({counts[grade]})
        </Button>
      ))}
    </div>
  )
}
