import { useState } from 'react';
import { ChartNoAxesCombined } from 'lucide-react';
import type { FoodReport } from '../../types';
import { buildCalorieHistory, type CaloriePeriod } from '../../utils/calorieHistory';

const periods = [
  { id: 'day', label: 'יומי' },
  { id: 'week', label: 'שבועי' },
  { id: 'month', label: 'חודשי' },
] as const;

export function CalorieTrendGraph({ reports, dailyTarget }: { reports: FoodReport[]; dailyTarget: number }) {
  const [period, setPeriod] = useState<CaloriePeriod>('day');
  const points = buildCalorieHistory(reports, dailyTarget, period);
  const max = Math.max(1, ...points.flatMap(({ calories, target }) => [calories, target]));
  const horizon = period === 'day' ? '7 ימים אחרונים' : period === 'week' ? '6 שבועות · התאריך הוא תחילת השבוע' : '6 חודשים אחרונים';

  return (
    <section aria-labelledby="calorie-trends-title" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
      <h2 id="calorie-trends-title" className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <ChartNoAxesCombined className="size-4 text-teal-700" aria-hidden="true" />
        קלוריות מול היעד
      </h2>
      <div role="group" aria-label="טווח גרף" className="grid grid-cols-3 gap-0.5 rounded-lg bg-slate-100 p-0.5">
        {periods.map(({ id, label }) => (
          <button
            type="button"
            key={id}
            aria-pressed={period === id}
            onClick={() => setPeriod(id)}
            className={`min-h-9 rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-teal-600 ${period === id ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-600">
        <span>{horizon}</span>
        <div className="flex gap-2.5">
          <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-teal-600" aria-hidden="true" /> דווח</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-slate-300" aria-hidden="true" /> יעד</span>
        </div>
      </div>
      <ul className="space-y-1.5">
        {points.map(({ key, label, calories, target, reportedDays }) => (
          <li key={key} className="grid min-h-8 grid-cols-[3.5rem_1fr_auto] items-center gap-1.5 text-[11px]">
            <span className="font-medium text-slate-700">{label}</span>
            <div aria-hidden="true" className="min-w-0 space-y-0.5">
              <div className="h-1.5 rounded-full bg-teal-600" style={{ width: `${calories / max * 100}%` }} />
              <div className="h-1.5 rounded-full bg-slate-300" style={{ width: `${target / max * 100}%` }} />
            </div>
            {reportedDays ? (
              <bdi className="min-w-[4.7rem] whitespace-nowrap text-end tabular-nums text-slate-600">
                <span className="sr-only">דווח </span><strong className="text-slate-800">{calories.toLocaleString()}</strong>
                <span aria-hidden="true"> / </span><span className="sr-only"> מתוך יעד של </span>{target.toLocaleString()}
              </bdi>
            ) : (
              <span className="min-w-[4.7rem] text-end text-slate-500">ללא דיווח{period === 'day' && <span className="sr-only">, יעד {target.toLocaleString()}</span>}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-[11px] leading-relaxed text-slate-600">
        שישי ושבת ב־40% מהיעד היומי. בגרף השבועי והחודשי היעד מחושב לפי ימי הדיווח.
      </p>
    </section>
  );
}
