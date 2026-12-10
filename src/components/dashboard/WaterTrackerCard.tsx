import { useState, type FormEvent } from 'react';
import { Droplet, Minus, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function WaterTrackerCard() {
  const { userProfile, selectedDateWaterMl, addWater, setWater, selectedDate } = useApp();
  const [editAmount, setEditAmount] = useState<string | null>(null);
  const target = userProfile?.waterTargetMl || 2500;

  function save(event: FormEvent) {
    event.preventDefault();
    if (editAmount === null || editAmount === '') return;
    setWater(Number(editAmount), selectedDate);
    setEditAmount(null);
  }

  return (
    <section id="water-tracker-card" aria-label="שתיית מים" className="rounded-xl border border-slate-200 bg-white px-2.5 py-0.5">
      <div className="flex min-h-10 items-center gap-1.5">
        <Droplet className="size-4 shrink-0 text-sky-700" aria-hidden="true" />
        {editAmount === null ? (
          <button type="button" onClick={() => setEditAmount(String(selectedDateWaterMl))} className="min-h-10 text-start text-xs text-slate-600" aria-label="ערוך כמות מים">
            <span className="font-semibold text-slate-800">מים</span>{' '}
            <bdi>{selectedDateWaterMl.toLocaleString()} / {target.toLocaleString()}</bdi> מ״ל
          </button>
        ) : (
          <form onSubmit={save} className="flex min-w-0 items-center gap-1.5">
            <input autoFocus type="number" min="0" step="1" required aria-label="כמות מים במ״ל" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} className="w-16 rounded-md border border-slate-300 px-1 py-1 text-sm" />
            <button type="submit" className="text-xs font-semibold text-teal-800">שמור</button>
            <button type="button" onClick={() => setEditAmount(null)} className="text-xs text-slate-600">ביטול</button>
          </form>
        )}
        {editAmount === null && (
          <div className="ms-auto flex items-center gap-1">
            <button id="water-minus-btn" type="button" disabled={selectedDateWaterMl === 0} onClick={() => addWater(-250)} aria-label="הפחת 250 מ״ל" className="grid min-h-10 w-8 place-items-center rounded-md text-slate-600 hover:bg-slate-50 disabled:opacity-35"><Minus className="size-3.5" /></button>
            <button id="water-add-cup-btn" type="button" onClick={() => addWater(250)} aria-label="הוסף כוס, 250 מ״ל" className="flex min-h-10 items-center gap-0.5 rounded-md px-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50"><Plus className="size-3" />250</button>
            <button id="water-add-bottle-btn" type="button" onClick={() => addWater(500)} aria-label="הוסף בקבוק, 500 מ״ל" className="flex min-h-10 items-center gap-0.5 rounded-md px-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50"><Plus className="size-3" />500</button>
          </div>
        )}
      </div>
    </section>
  );
}
