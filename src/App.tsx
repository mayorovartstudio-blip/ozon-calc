import { useState, useEffect } from 'react';
import { Activity, MeetingRecord, DailyPlan, Screen } from './types';
import { ACTIVITIES } from './data/activities';
import { loadRecords, saveRecords, loadPlan, savePlan, getTodayKey } from './utils/storage';
import HomeScreen from './components/HomeScreen';
import ActivityScreen from './components/ActivityScreen';
import ReportScreen from './components/ReportScreen';
import ProfileScreen from './components/ProfileScreen';

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [currentTab, setCurrentTab] = useState<'home' | 'report' | 'profile'>('home');
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [records, setRecords] = useState<MeetingRecord[]>(loadRecords());
  const [plan, setPlan] = useState<DailyPlan | null>(loadPlan());

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  useEffect(() => {
    if (plan) savePlan(plan);
  }, [plan]);

  // Сброс плана при смене дня
  useEffect(() => {
    const saved = loadPlan();
    if (saved && saved.date !== getTodayKey()) {
      setPlan(null);
    }
  }, []);

  const handleActivityClick = (activity: Activity) => {
    setCurrentActivity(activity);
    setScreen('activity');
  };

  const handleBack = () => {
    setScreen('home');
    setCurrentActivity(null);
  };

  const handleSaveRecord = (record: MeetingRecord) => {
    setRecords([...records, record]);
  };

  const handleSavePlan = (newPlan: DailyPlan) => {
    setPlan(newPlan);
  };

  const handleClearAll = () => {
    setRecords([]);
    setPlan(null);
    localStorage.removeItem('ozon_calc_records');
    localStorage.removeItem('ozon_calc_plan');
  };

  const handleTabChange = (tab: 'home' | 'report' | 'profile') => {
    setCurrentTab(tab);
    setScreen('home');
    setCurrentActivity(null);
  };

  if (screen === 'activity' && currentActivity) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f23' }}>
        <ActivityScreen
          activity={currentActivity}
          onSaveRecord={handleSaveRecord}
          onBack={handleBack}
        />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f0f23' }}>
      {currentTab === 'home' && (
        <HomeScreen
          records={records}
          plan={plan}
          onSavePlan={handleSavePlan}
          onActivityClick={handleActivityClick}
          onClearAll={handleClearAll}
          onTabChange={handleTabChange}
          currentTab={currentTab}
        />
      )}
      {currentTab === 'report' && (
        <ReportScreen
          records={records}
          plan={plan}
          onTabChange={handleTabChange}
          currentTab={currentTab}
        />
      )}
      {currentTab === 'profile' && (
        <ProfileScreen
          records={records}
          onClearAll={handleClearAll}
          onTabChange={handleTabChange}
          currentTab={currentTab}
        />
      )}
    </div>
  );
}

export default App;