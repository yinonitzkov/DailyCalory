import { TrendingUp } from 'lucide-react';
import type { CaloriePoint } from '../../utils/calorieHistory';

export function WeeklyAiInsightsCard({ history }: { history: CaloriePoint[] }) {
  const reported = history.filter((day) => day.reportedDays > 0);
  const count = reported.length;
  const average = count ? Math.round(reported.reduce((sum, day) => sum + day.calories, 0) / count) : 0;
  const averageTarget = count ? Math.round(reported.reduce((sum, day) => sum + day.target, 0) / count) : 0;
  const difference = average - averageTarget;
  const direction = difference > 0 ? 'מעל' : 'מתחת';

  return (
    <section id="weekly-ai-insights-card" className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <TrendingUp className="size-4 text-teal-700" aria-hidden="true" /> תובנות שבועיות
      </h2>
      {count ? (
        <>
          <p className="text-sm text-slate-700">ממוצע של <strong>{average.toLocaleString()} קק״ל</strong> ביום שדווח.</p>
          <p className="text-xs text-slate-600">
            {difference === 0 ? 'הממוצע תואם ליעד' : `${Math.abs(difference).toLocaleString()} קק״ל ${direction} ליעד בממוצע`} · {count} מתוך {history.length} ימים עם דיווח
          </p>
        </>
      ) : (
        <p className="text-xs text-slate-600">אין דיווחי אוכל בשבעת הימים האחרונים.</p>
      )}
    </section>
  );
}
