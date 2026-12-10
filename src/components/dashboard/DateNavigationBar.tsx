import React from 'react';
import { ChevronRight, ChevronLeft, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLocalDateString } from '../../utils/dateUtils';

export const DateNavigationBar: React.FC = () => {
  const { selectedDate, setSelectedDate } = useApp();
  const todayStr = getLocalDateString(new Date());
  const isToday = selectedDate === todayStr;

  const handlePrevDay = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(getLocalDateString(d));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    setSelectedDate(getLocalDateString(d));
  };

  const handleResetToday = () => {
    setSelectedDate(todayStr);
  };

  const formatDateLabel = (dateStr: string) => {
    if (dateStr === todayStr) return 'היום';
    const d = new Date(dateStr + 'T12:00:00');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (dateStr === getLocalDateString(yesterday)) return 'אתמול';
    
    const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    const dayName = dayNames[d.getDay()];
    const formatted = `${d.getDate()}/${d.getMonth() + 1}`;
    return `יום ${dayName}, ${formatted}`;
  };

  return (
    <div
      id="date-navigation-bar"
      className="flex min-h-9 items-center justify-between text-slate-800"
    >
      {/* Right button: Go to next day (RTL) */}
      <button
        id="date-nav-next-btn"
        onClick={handleNextDay}
        className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
        title="יום הבא"
      >
        <ChevronRight className="size-4" />
      </button>

      {/* Center: Selected date display & quick date picker */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="date-picker-input"
          className="cursor-pointer flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-slate-100"
        >
          <CalendarIcon className="w-4 h-4 text-teal-700" />
          <span>{formatDateLabel(selectedDate)}</span>
        </label>
        <input
          id="date-picker-input"
          type="date"
          value={selectedDate}
          max={getLocalDateString(new Date(Date.now() + 1000 * 60 * 60 * 24 * 30))}
          onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          className="sr-only"
        />

        {!isToday && (
          <button
            id="date-nav-today-btn"
            onClick={handleResetToday}
            className="flex items-center gap-1 text-xs font-medium rounded-lg px-2 py-1 text-teal-800 hover:bg-teal-50"
          >
            <RotateCcw className="w-3 h-3" />
            <span>חזור להיום</span>
          </button>
        )}
      </div>

      {/* Left button: Go to prev day (RTL) */}
      <button
        id="date-nav-prev-btn"
        onClick={handlePrevDay}
        className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
        title="יום קודם"
      >
        <ChevronLeft className="size-4" />
      </button>
    </div>
  );
};
