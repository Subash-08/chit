export type ChitType = 'Daily' | 'Weekly' | 'Monthly';
export type DueStatus = 'Paid' | 'Partial' | 'Pending' | 'Overdue' | 'Upcoming';

export function startOfDay(date: Date | string): Date {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function generateDueDates(
  type: ChitType,
  startDateInput: Date | string,
  duration: number,
  collectByDay?: number | null,
): Date[] {
  const start = startOfDay(startDateInput);
  const dates: Date[] = [];

  for (let i = 0; i < duration; i++) {
    if (type === 'Daily') {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      dates.push(d);
    } else if (type === 'Weekly') {
      const d = new Date(start);
      d.setDate(start.getDate() + i * 7);
      dates.push(d);
    } else {
      const targetYear = start.getFullYear();
      const targetMonth = start.getMonth() + i;
      const anchorDay = collectByDay && collectByDay >= 1 ? collectByDay : start.getDate();
      const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
      dates.push(new Date(targetYear, targetMonth, Math.min(anchorDay, lastDay)));
    }
  }
  return dates;
}

export function computeEndDate(
  type: ChitType,
  startDateInput: Date | string,
  duration: number,
  collectByDay?: number | null,
): Date {
  const dates = generateDueDates(type, startDateInput, duration, collectByDay);
  return dates.length ? dates[dates.length - 1] : startOfDay(startDateInput);
}

export function computeDueStatus(
  amount: number,
  paidAmount: number,
  dueDate: Date | string,
  todayRef: Date = new Date(),
): DueStatus {
  if (paidAmount >= amount) return 'Paid';
  if (paidAmount > 0) return 'Partial';
  const today = startOfDay(todayRef).getTime();
  const due = startOfDay(dueDate).getTime();
  if (due === today) return 'Pending';
  if (due < today) return 'Overdue';
  return 'Upcoming';
}

export function getActiveDueNo(dueDates: Date[], todayRef: Date = new Date()): number {
  const today = startOfDay(todayRef).getTime();
  let active = 1;
  for (let i = 0; i < dueDates.length; i++) {
    if (startOfDay(dueDates[i]).getTime() <= today) {
      active = i + 1;
    }
  }
  return active;
}
