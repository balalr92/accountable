import { formatWeekdayDate } from './dates'

export type FollowUpGroup = 'overdue' | 'due_today' | 'upcoming'

export interface FollowUpCounts {
  overdue: number
  due_today: number
  upcoming: number
}

/** The tab that opens first: Overdue, then Today, then Upcoming. */
export function firstTab(counts: FollowUpCounts): FollowUpGroup {
  if (counts.overdue > 0) return 'overdue'
  if (counts.due_today > 0) return 'due_today'
  return 'upcoming'
}

export function timeLabel(group: FollowUpGroup, days: number, date: string): string {
  if (group === 'overdue') return days === 1 ? '1 day' : `${days} days`
  if (group === 'due_today') return 'Today'
  return formatWeekdayDate(date)
}

export const EMPTY_TEXT: Record<FollowUpGroup, string> = {
  overdue: 'Nothing overdue',
  due_today: 'Nothing due today',
  upcoming: 'No follow-ups due in the next 14 days',
}
