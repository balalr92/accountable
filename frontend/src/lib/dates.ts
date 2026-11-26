/** Dates read as `21 Nov 2026`. "Today" is the browser's local date (K7). */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const pad = (n: number) => String(n).padStart(2, '0')

export function parseDay(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toIsoDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function today(now: Date = new Date()): string {
  return toIsoDay(now)
}

export function addDays(iso: string, days: number): string {
  const date = parseDay(iso)
  date.setDate(date.getDate() + days)
  return toIsoDay(date)
}

export function formatDate(iso: string): string {
  const date = parseDay(iso)
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function formatDayMonth(iso: string): string {
  const date = parseDay(iso)
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`
}

export function formatWeekdayDate(iso: string): string {
  const date = parseDay(iso)
  return `${WEEKDAYS[date.getDay()].slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function formatLongToday(now: Date = new Date()): string {
  return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`
}

export function formatDateTime(timestamp: string): string {
  const date = new Date(timestamp)
  return `${formatDate(toIsoDay(date))}, ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** "2h ago", "Yesterday", "3 days ago"; older than a week shows the date. */
export function relativeTime(timestamp: string, now: Date = new Date()): string {
  const then = new Date(timestamp)
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const sameDay = toIsoDay(then) === toIsoDay(now)
  if (sameDay) return `${Math.floor(minutes / 60)}h ago`
  const days = Math.round(
    (parseDay(toIsoDay(now)).getTime() - parseDay(toIsoDay(then)).getTime()) / 86_400_000,
  )
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return formatDate(toIsoDay(then))
}

export function greeting(now: Date = new Date()): string {
  const hour = now.getHours()
  if (hour >= 5 && hour < 12) return 'Good morning.'
  if (hour >= 12 && hour < 18) return 'Good afternoon.'
  return 'Good evening.'
}

/** An activity's timestamp from a picked day plus the current local time (K7). */
export function timestampForDay(day: string, now: Date = new Date()): string {
  const date = parseDay(day)
  date.setHours(now.getHours(), now.getMinutes(), now.getSeconds())
  return date.toISOString()
}
