import { Flame } from 'lucide-react';
import type { DailySummary } from '../../types';

export function DailyMacroCard({ summary }: { summary: DailySummary }) {
  const { totalCalories, targetCalories, totalProteinG, totalCarbsG, totalFatG, totalFiberG } = summary;
  const remaining = targetCalories - totalCalories;
  const percent = Math.min(100, (totalCalories / targetCalories) * 100);

  return (
    <section id="daily-macro-summary-card" aria-label="סיכום קלוריות יומי" className="space-y-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className={remaining < 0 ? 'text-amber-800' : 'text-teal-800'}>
          <span className="block text-xs font-semibold">{remaining < 0 ? 'מעל היעד' : 'נותרו'}</span>
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <strong className="text-4xl leading-none font-extrabold tabular-nums" id="remaining-calories">{Math.abs(remaining).toLocaleString()}</strong>
            <span className="text-xs font-semibold">קק״ל</span>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs text-slate-600">
          <Flame className="size-3.5 shrink-0 text-teal-700" aria-hidden="true" />
          <span>{totalCalories.toLocaleString()} מתוך {targetCalories.toLocaleString()} קק״ל</span>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <div className={remaining < 0 ? 'h-full rounded-full bg-amber-500' : 'h-full rounded-full bg-teal-600'} style={{ width: `${percent}%` }} />
      </div>
      <p className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
        <span>חלבון {totalProteinG} ג׳</span><span>פחמימות {totalCarbsG} ג׳</span><span>שומן {totalFatG} ג׳</span><span>סיבים {totalFiberG} ג׳</span>
      </p>
    </section>
  );
}
