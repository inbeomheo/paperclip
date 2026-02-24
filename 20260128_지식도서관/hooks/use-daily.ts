"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { DailyNote, CreateDailyNoteInput } from "@/types"
import { getTodayDateString } from "@/lib/utils"

const DAILY_KEY = ["daily"]

// 자동 생성 결과 타입
interface GenerateDailyNoteResult extends DailyNote {
  isNew: boolean
  reviewConceptsCount?: number
}

async function fetchDailyNote(date: string): Promise<DailyNote | null> {
  const res = await fetch(`/api/daily?date=${date}`)
  if (!res.ok) throw new Error("일간 노트를 불러오는데 실패했습니다.")
  return res.json()
}

async function fetchDailyNotes(): Promise<DailyNote[]> {
  const res = await fetch("/api/daily")
  if (!res.ok) throw new Error("일간 노트 목록을 불러오는데 실패했습니다.")
  return res.json()
}

async function saveDailyNote(input: CreateDailyNoteInput): Promise<DailyNote> {
  const res = await fetch("/api/daily", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "일간 노트 저장에 실패했습니다.")
  }
  return res.json()
}

async function generateDailyNote(
  date?: string
): Promise<GenerateDailyNoteResult> {
  const res = await fetch("/api/daily/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date }),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "일간 노트 자동 생성에 실패했습니다.")
  }
  return res.json()
}

export function useDailyNote(date?: string) {
  const targetDate = date || getTodayDateString()

  return useQuery({
    queryKey: [...DAILY_KEY, targetDate],
    queryFn: () => fetchDailyNote(targetDate),
  })
}

export function useDailyNotes() {
  return useQuery({
    queryKey: [...DAILY_KEY, "list"],
    queryFn: fetchDailyNotes,
  })
}

export function useSaveDailyNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: saveDailyNote,
    onSuccess: (data) => {
      const dateStr = new Date(data.date).toISOString().split("T")[0]
      queryClient.setQueryData([...DAILY_KEY, dateStr], data)
      queryClient.invalidateQueries({ queryKey: [...DAILY_KEY, "list"] })
    },
  })
}

export function useGenerateDailyNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: generateDailyNote,
    onSuccess: (data) => {
      const dateStr = new Date(data.date).toISOString().split("T")[0]
      queryClient.setQueryData([...DAILY_KEY, dateStr], data)
      queryClient.invalidateQueries({ queryKey: [...DAILY_KEY, "list"] })
    },
  })
}
