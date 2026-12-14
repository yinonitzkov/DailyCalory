import { lazy, Suspense, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { getLocalDateString } from './utils/dateUtils';
import { NavTab } from './types';
import { AppLayout } from './components/layout/AppLayout';
import { AppProvider, useApp } from './context/AppContext';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { TodayView } from './views/TodayView';
import { DashboardView } from './views/DashboardView';
import { WeightView } from './views/WeightView';
import { SettingsView } from './views/SettingsView';
const WorkoutsView = lazy(() => import('./views/workouts/WorkoutsView').then((module) => ({ default: module.WorkoutsView })));
import { useNotificationScheduler } from './hooks/useNotificationScheduler';
import { ErrorBoundary } from './components/common/ErrorBoundary';

function MainAppContent() {
  const { isOnboardingCompleted, setSelectedDate } = useApp();
  const [entryParams] = useState(() => new URLSearchParams(window.location.search));
  const [activeTab, setActiveTab] = useState<NavTab>(() => entryParams.get('tab') === 'weight' ? 'weight' : 'today');

  useNotificationScheduler(isOnboardingCompleted);

  useEffect(() => {
    if (isOnboardingCompleted && entryParams.get('tab') !== 'weight') {
      document.getElementById('food-input-field')?.focus({ preventScroll: true });
    }
  }, [entryParams, isOnboardingCompleted]);

  // If user hasn't completed onboarding, show the wizard
  if (!isOnboardingCompleted) {
    return <OnboardingWizard />;
  }

  const handleQuickReport = () => {
    flushSync(() => {
      setSelectedDate(getLocalDateString());
      setActiveTab('today');
    });
    document.getElementById('food-input-field')?.focus();
  };

  return (
    <AppLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onQuickReportClick={handleQuickReport}
    >
      {/* 1. Today View */}
      {activeTab === 'today' && (
        <div id="view-today">
          <TodayView />
        </div>
      )}

      {activeTab === 'dashboard' && <DashboardView />}

      {/* 2. Weight View */}
      {activeTab === 'weight' && (
        <div id="view-weight">
          <WeightView />
        </div>
      )}

      {activeTab === 'workouts' && (
        <div id="view-workouts">
          <Suspense fallback={<div className="rounded-2xl bg-white p-6 text-center text-slate-500">טוען אימונים…</div>}>
            <WorkoutsView />
          </Suspense>
        </div>
      )}

      {/* 3. Settings View */}
      {activeTab === 'settings' && (
        <div id="view-settings">
          <SettingsView />
        </div>
      )}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainAppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
