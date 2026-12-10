import { Flame } from 'lucide-react';
import type { DailySummary } from '../../types';

export function DailyMacroCard({ summary }: { summary: DailySummary }) {
  const { totalCalories, targetCalories, totalProteinG, totalCarbsG, totalFatG, totalFiberG } = summary;
  const remaining = targetCalories - totalCalories;
  const percent = Math.min(100, (totalCalories / targetCalories) * 100);

  return (
    <section id="daily-macro-summary-card" aria-label="סיכום קלוריות יומי" className="space-y-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Flame className="size-4 shrink-0 text-teal-700" aria-hidden="true" />
          <span><strong className="text-base text-slate-900">{totalCalories.toLocaleString()}</strong> מתוך {targetCalories.toLocaleString()} קק״ל</span>
        </div>
        <span className={remaining < 0 ? 'text-xs font-semibold text-amber-800' : 'text-xs text-slate-600'}>
          {remaining < 0 ? 'מעל היעד ב־' : 'נותרו '}{Math.abs(remaining).toLocaleString()}
        </span>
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
