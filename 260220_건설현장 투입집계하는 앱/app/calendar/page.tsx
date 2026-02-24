import { DeploymentCalendar } from '@/components/calendar/deployment-calendar'

export default function CalendarPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">캘린더</h1>
      <DeploymentCalendar />
    </div>
  )
}
