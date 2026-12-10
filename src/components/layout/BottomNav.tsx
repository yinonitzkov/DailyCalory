import { ChartNoAxesCombined, Dumbbell, Flame, Scale, Settings } from 'lucide-react';
import type { NavTab } from '../../types';

const tabs = [
  { id: 'today', label: 'היום', icon: Flame },
  { id: 'dashboard', label: 'דשבורד', icon: ChartNoAxesCombined },
  { id: 'weight', label: 'משקל', icon: Scale },
  { id: 'workouts', label: 'אימונים', icon: Dumbbell },
  { id: 'settings', label: 'הגדרות', icon: Settings },
] as const;

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav id="bottom-navigation-bar" aria-label="ניווט ראשי" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-md items-center px-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`nav-tab-${id}`}
            type="button"
            onClick={() => onTabChange(id)}
            aria-current={activeTab === id ? 'page' : undefined}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-teal-600 ${activeTab === id ? 'text-teal-800' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Icon className={`size-5 ${activeTab === id ? 'stroke-[2.5]' : 'stroke-2'}`} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
