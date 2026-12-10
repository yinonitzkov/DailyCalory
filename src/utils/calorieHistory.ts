import type { FoodReport } from '../types';
import { getLocalDateString, parseDateSafe } from './dateUtils';

export type CaloriePeriod = 'day' | 'week' | 'month';

export interface CaloriePoint {
  key: string;
  label: string;
  calories: number;
  target: number;
  reportedDays: number;
}

export function calorieTargetForDate(date: string | Date, normalTarget: number): number {
  const day = parseDateSafe(date).getDay();
  return day === 5 || day === 6 ? Math.max(1, Math.round(normalTarget * 0.4)) : normalTarget;
}

function shiftDays(date: Date, days: number): Date {
  const moved = new Date(date);
  moved.setDate(moved.getDate() + days);
  return moved;
}

const dayLabel = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric' });
const monthLabel = new Intl.DateTimeFormat('he-IL', { month: 'short' });

export function buildCalorieHistory(
  reports: FoodReport[],
  normalTarget: number,
  period: CaloriePeriod,
  today = new Date(),
): CaloriePoint[] {
  const caloriesByDay = new Map<string, number>();
  for (const report of reports) {
    if (report.status !== 'saved') continue;
    const date = getLocalDateString(parseDateSafe(report.recordedAt));
    caloriesByDay.set(date, (caloriesByDay.get(date) ?? 0) + (report.calories || 0));
  }

  const weekStart = shiftDays(today, -today.getDay());
  const periodCount = period === 'day' ? 7 : 6;
  const todayKey = getLocalDateString(today);

  return Array.from({ length: periodCount }, (_, index) => {
    const distance = periodCount - 1 - index;
    const start = period === 'day'
      ? shiftDays(today, -distance)
      : period === 'week'
        ? shiftDays(weekStart, -distance * 7)
        : new Date(today.getFullYear(), today.getMonth() - distance, 1);
    const end = period === 'month'
      ? new Date(start.getFullYear(), start.getMonth() + 1, 1)
      : shiftDays(start, period === 'week' ? 7 : 1);
    let calories = 0;
    let target = 0;
    let reportedDays = 0;

    for (let date = start; date < end; date = shiftDays(date, 1)) {
      const dateKey = getLocalDateString(date);
      if (dateKey > todayKey) break;
      const dailyCalories = caloriesByDay.get(dateKey);
      if (dailyCalories === undefined) continue;
      calories += dailyCalories;
      target += calorieTargetForDate(date, normalTarget);
      reportedDays++;
    }

    return {
      key: getLocalDateString(start),
      label: period === 'month' ? monthLabel.format(start) : dayLabel.format(start),
      calories: Math.round(calories),
      target: period === 'day' ? calorieTargetForDate(start, normalTarget) : target,
      reportedDays,
    };
  });
}
