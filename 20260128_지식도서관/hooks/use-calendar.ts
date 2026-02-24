import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

export interface CalendarEvent {
  id: string
  title: string
  description: string | null
  startDate: string
  endDate: string | null
  allDay: boolean
  conceptId: string | null
  color: string
  createdAt: string
  updatedAt: string
}

export interface CreateEventInput {
  title: string
  description?: string
  startDate: string
  endDate?: string
  allDay?: boolean
  conceptId?: string
  color?: string
}

export interface UpdateEventInput {
  title?: string
  description?: string
  startDate?: string
  endDate?: string | null
  allDay?: boolean
  conceptId?: string | null
  color?: string
}

// 캘린더 이벤트 조회
export function useCalendarEvents(startDate?: string, endDate?: string) {
  return useQuery<CalendarEvent[]>({
    queryKey: ["calendar", startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (startDate) params.set("start", startDate)
      if (endDate) params.set("end", endDate)
      const res = await fetch(`/api/calendar?${params}`)
      if (!res.ok) throw new Error("캘린더 로드 실패")
      return res.json()
    },
  })
}

// 이벤트 생성
export function useCreateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateEventInput) => {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error("이벤트 생성 실패")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar"] })
    },
  })
}

// 이벤트 수정
export function useUpdateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateEventInput }) => {
      const res = await fetch(`/api/calendar/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error("이벤트 수정 실패")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar"] })
    },
  })
}

// 이벤트 삭제
export function useDeleteEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/calendar/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("이벤트 삭제 실패")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar"] })
    },
  })
}
