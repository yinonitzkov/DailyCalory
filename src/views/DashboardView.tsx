import { useState } from 'react';
import { CalorieTrendGraph } from '../components/dashboard/CalorieTrendGraph';
import { WeeklyAiInsightsCard } from '../components/dashboard/WeeklyAiInsightsCard';
import { WeightSummaryBar } from '../components/dashboard/WeightSummaryBar';
import { LogWeightSheet } from '../components/modals/LogWeightSheet';
import { useApp } from '../context/AppContext';
import { buildCalorieHistory } from '../utils/calorieHistory';

export function DashboardView() {
  const { foodReports, userProfile, latestWeight, weightEntries, addWeightEntry } = useApp();
  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false);
  const dailyTarget = userProfile?.calorieTargetKcal || 2000;
  const dailyHistory = buildCalorieHistory(foodReports, dailyTarget, 'day');

  return (
    <div id="view-dashboard" className="space-y-3">
      <h1 className="text-lg font-bold text-slate-900">דשבורד</h1>
      <CalorieTrendGraph reports={foodReports} dailyTarget={dailyTarget} />
      <WeeklyAiInsightsCard history={dailyHistory} />
      <WeightSummaryBar
        currentWeight={latestWeight.current}
        diff={latestWeight.diff}
        recordedAt={latestWeight.date}
        targetWeightKg={userProfile?.targetWeightKg}
        recentWeights={weightEntries}
        onLogWeightClick={() => setIsWeightModalOpen(true)}
      />
      <LogWeightSheet
        isOpen={isWeightModalOpen}
        onClose={() => setIsWeightModalOpen(false)}
        onSaveWeight={addWeightEntry}
        initialWeight={latestWeight.current}
        previousWeight={latestWeight.current}
      />
    </div>
  );
}
