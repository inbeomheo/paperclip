"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  useCalendarEvents,
  useCreateEvent,
  useDeleteEvent,
  CalendarEvent,
} from "@/hooks/use-calendar"
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns"
import { ko } from "date-fns/locale"

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

export function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newEventTitle, setNewEventTitle] = useState("")

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const { data: events = [] } = useCalendarEvents(
    calendarStart.toISOString(),
    calendarEnd.toISOString()
  )
  const createEvent = useCreateEvent()
  const deleteEvent = useDeleteEvent()

  const days = useMemo(
    () => eachDayOfInterval({ start: calendarStart, end: calendarEnd }),
    [calendarStart, calendarEnd]
  )

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    events.forEach((event) => {
      const dateKey = format(new Date(event.startDate), "yyyy-MM-dd")
      if (!map.has(dateKey)) map.set(dateKey, [])
      map.get(dateKey)!.push(event)
    })
    return map
  }, [events])

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1))
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1))
  const handleToday = () => setCurrentDate(new Date())

  const handleAddEvent = async () => {
    if (!selectedDate || !newEventTitle.trim()) return

    await createEvent.mutateAsync({
      title: newEventTitle.trim(),
      startDate: selectedDate.toISOString(),
      allDay: true,
    })

    setNewEventTitle("")
    setShowAddForm(false)
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm("이벤트를 삭제하시겠습니까?")) return
    await deleteEvent.mutateAsync(eventId)
  }

  const selectedDateEvents = selectedDate
    ? eventsByDate.get(format(selectedDate, "yyyy-MM-dd")) || []
    : []

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* 캘린더 그리드 */}
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg">
            {format(currentDate, "yyyy년 M월", { locale: ko })}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleToday}>
              오늘
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* 요일 헤더 */}
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS.map((day, i) => (
              <div
                key={day}
                className={`text-center text-sm font-medium py-2 ${
                  i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : ""
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* 날짜 그리드 */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const dateKey = format(day, "yyyy-MM-dd")
              const dayEvents = eventsByDate.get(dateKey) || []
              const isCurrentMonth = isSameMonth(day, currentDate)
              const isToday = isSameDay(day, new Date())
              const isSelected = selectedDate && isSameDay(day, selectedDate)
              const dayOfWeek = day.getDay()

              return (
                <button
                  key={dateKey}
                  onClick={() => setSelectedDate(day)}
                  className={`
                    min-h-[80px] p-1 rounded-md border transition-colors text-left
                    ${isCurrentMonth ? "bg-card" : "bg-muted/30 text-muted-foreground"}
                    ${isToday ? "border-primary" : "border-transparent"}
                    ${isSelected ? "ring-2 ring-primary" : ""}
                    hover:bg-accent
                  `}
                >
                  <div
                    className={`text-sm font-medium mb-1 ${
                      dayOfWeek === 0
                        ? "text-red-500"
                        : dayOfWeek === 6
                        ? "text-blue-500"
                        : ""
                    }`}
                  >
                    {format(day, "d")}
                  </div>
                  <div className="space-y-0.5">
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className="text-xs truncate px-1 py-0.5 rounded"
                        style={{ backgroundColor: event.color + "30", color: event.color }}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-muted-foreground px-1">
                        +{dayEvents.length - 3}개 더
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 선택된 날짜 상세 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg">
            {selectedDate
              ? format(selectedDate, "M월 d일 (E)", { locale: ko })
              : "날짜를 선택하세요"}
          </CardTitle>
          {selectedDate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="h-4 w-4 mr-1" />
              추가
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {/* 이벤트 추가 폼 */}
          {showAddForm && (
            <div className="flex gap-2 mb-4">
              <Input
                placeholder="이벤트 제목"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddEvent()}
                autoFocus
              />
              <Button size="sm" onClick={handleAddEvent} disabled={createEvent.isPending}>
                저장
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowAddForm(false)
                  setNewEventTitle("")
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* 이벤트 목록 */}
          {selectedDate ? (
            selectedDateEvents.length > 0 ? (
              <div className="space-y-2">
                {selectedDateEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-2 rounded-md border"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: event.color }}
                      />
                      <span className="font-medium">{event.title}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteEvent(event.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                이벤트가 없습니다
              </p>
            )
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              캘린더에서 날짜를 클릭하세요
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
