import { useState, useEffect } from 'react';
import { Button } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, LogoutOutlined } from '@ant-design/icons';
import { Activity, MeetingRecord, DailyPlan, Screen } from './types';
import { ACTIVITIES } from './data/activities';
import { loadRecords, saveRecords, loadPlan, savePlan, getTodayKey } from './utils/storage';
import StartScreen from './components/StartScreen';
import HomeScreen from './components/HomeScreen';
import ActivityScreen from './components/ActivityScreen';
import ReportScreen from './components/ReportScreen';
import HistoryScreen from './components/HistoryScreen';
import LoginScreen from './components/LoginScreen';

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [currentTab, setCurrentTab] = useState<'home' | 'report' | 'profile'>('home');
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [records, setRecords] = useState<MeetingRecord[]>(loadRecords());
  const [plan, setPlan] = useState<DailyPlan | null>(loadPlan());
  const [showStartScreen, setShowStartScreen] = useState(!plan);

  // Авторизация
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token');
  });

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  useEffect(() => {
    if (plan) savePlan(plan);
  }, [plan]);

  useEffect(() => {
    const saved = loadPlan();
    if (saved && saved.date !== getTodayKey()) {
      setPlan(null);
      setShowStartScreen(true);
    }
  }, []);

  const handleLogin = (newToken: string, user: any) => {
    setToken(newToken);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setCurrentUser(null);
    setRecords([]);
    setPlan(null);
    setShowStartScreen(true);
  };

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
    setShowStartScreen(false);
    setScreen('home');
    setCurrentTab('home');
    setCurrentActivity(null);
  };

  const handleClearAll = () => {
    setRecords([]);
    setPlan(null);
    setShowStartScreen(true);
    localStorage.removeItem('ozon_calc_records');
    localStorage.removeItem('ozon_calc_plan');
  };

  const handleTabChange = (tab: 'home' | 'report' | 'profile') => {
    setCurrentTab(tab);
    setScreen('home');
    setCurrentActivity(null);
  };

  const goToStartScreen = () => {
    setShowStartScreen(true);
  };

  const goToHomeScreen = () => {
    setShowStartScreen(false);
    setCurrentTab('home');
    setScreen('home');
    setCurrentActivity(null);
  };

  // 🔐 Если нет токена — показываем экран входа
  if (!token || !currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f23' }}>
        <LoginScreen onLogin={handleLogin} />
      </div>
    );
  }

  const arrowBtnStyle = {
    background: 'transparent',
    color: '#a0a0b0',
    border: 'none',
    padding: '0 12px 0 0',
    fontSize: 13,
    height: 36,
  };

  const NavArrows = () => (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        zIndex: 200,
        background: 'linear-gradient(180deg, #0f0f23 60%, transparent)',
      }}
    >
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={goToStartScreen}
        style={arrowBtnStyle}
      >
        На старт
      </Button>

      <div style={{ flex: 1 }} />

      {/* ✅ Исправлено: <Text> → <span> */}
      <span style={{ color: '#a0a0b0', fontSize: 12 }}>
        👤 {currentUser.full_name}
      </span>

      <div style={{ flex: 1 }} />

      <Button
        onClick={goToHomeScreen}
        style={{
          ...arrowBtnStyle,
          padding: '0 0 0 12px',
        }}
      >
        На главную
        <ArrowRightOutlined style={{ marginLeft: 4 }} />
      </Button>

      <Button
        icon={<LogoutOutlined />}
        onClick={handleLogout}
        style={{
          ...arrowBtnStyle,
          color: '#ef4444',
          padding: '0 0 0 12px',
        }}
        title="Выйти"
      />
    </div>
  );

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

  if (showStartScreen) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f23', position: 'relative' }}>
        <NavArrows />
        <div style={{ paddingTop: 50 }}>
          <StartScreen onStart={handleSavePlan} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f0f23', position: 'relative' }}>
      <NavArrows />
      <div style={{ paddingTop: 50 }}>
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
          <HistoryScreen
            records={records}
            plan={plan}
            onTabChange={handleTabChange}
            currentTab={currentTab}
          />
        )}
      </div>
    </div>
  );
}

export default App;