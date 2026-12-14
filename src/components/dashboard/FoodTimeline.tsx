import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import type { FoodReport, FoodComponent } from '../../types';
import { formatTimeHebrew } from '../../utils/dateUtils';

interface FoodTimelineProps {
  reports: FoodReport[];
  disabled?: boolean;
  onDeleteReport: (reportId: string) => void;
  onOpenReportDetails: (report: FoodReport) => void;
  onEditComponent: (component: FoodComponent, report: FoodReport) => void;
}

export function FoodTimeline({ reports, disabled, onDeleteReport, onOpenReportDetails, onEditComponent }: FoodTimelineProps) {
  return (
    <section id="food-reports-timeline" aria-labelledby="food-timeline-title" className="space-y-2">
      <h2 id="food-timeline-title" className="px-0.5 text-sm font-bold text-slate-900">יומן אוכל</h2>
      {reports.length === 0 && (
        <p id="empty-day-state" className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">אין דיווחי אוכל ביום הזה.</p>
      )}
      {reports.map((report) => (
        <article key={report.id} id={`report-item-${report.id}`} className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
          <div className="flex items-center gap-1">
            <button type="button" disabled={disabled} onClick={() => onOpenReportDetails(report)} className="flex min-h-9 min-w-0 flex-1 items-center gap-1 text-start text-xs font-semibold text-slate-900 hover:text-teal-800" aria-label={`פרטי דיווח: ${report.originalText}`}>
              <ChevronLeft className="size-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="truncate">{report.originalText}</span>
            </button>
            <span className="shrink-0 text-[11px] text-slate-500">{formatTimeHebrew(report.recordedAt)}</span>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-teal-800">{report.calories.toLocaleString()} קק״ל</span>
            <button type="button" disabled={disabled} onClick={() => onDeleteReport(report.id)} aria-label={`מחק דיווח: ${report.originalText}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700">
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <ul className="border-t border-slate-100">
            {report.components.map((component) => (
              <li key={component.id}>
                <button type="button" disabled={disabled} onClick={() => onEditComponent(component, report)} aria-label={`ערוך או מחק רכיב: ${component.name}, ${component.calories.toLocaleString()} קק״ל`} className="flex min-h-8 w-full items-center gap-1.5 rounded-md px-1 text-start text-[11px] text-slate-700 hover:bg-teal-50">
                  <span className="min-w-0 grow truncate">{component.name}</span>
                  <span className="shrink-0 whitespace-nowrap text-slate-600">{component.quantityValue} {component.quantityUnit}</span>
                  <span className="shrink-0 whitespace-nowrap font-semibold text-teal-800">{component.calories.toLocaleString()} קק״ל</span>
                  <Pencil className="size-3 shrink-0 text-teal-700" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
