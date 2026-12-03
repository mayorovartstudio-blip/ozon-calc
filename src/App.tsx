import { useState, useEffect } from 'react';
import { Button, message } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, LogoutOutlined } from '@ant-design/icons';
import { Activity, MeetingRecord, DailyPlan, Screen } from './types';
import { loadRecords, loadPlan, getTodayKey } from './utils/storage';
import {
  fetchTodayPlan,
  apiSavePlan,
  fetchRecords,
  apiSaveRecord,
  apiClearAll,
  apiImport,
} from './utils/api';
import StartScreen from './components/StartScreen';
import HomeScreen from './components/HomeScreen';
import ActivityScreen from './components/ActivityScreen';
import ReportScreen from './components/ReportScreen';
import HistoryScreen from './components/HistoryScreen';
import LoginScreen from './components/LoginScreen';
import LeaderScreen from './components/LeaderScreen';
import AdminScreen from './components/AdminScreen';

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [currentTab, setCurrentTab] = useState<'home' | 'report' | 'profile'>('home');
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [records, setRecords] = useState<MeetingRecord[]>([]);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [showStartScreen, setShowStartScreen] = useState(true);
  const [loading, setLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));

  useEffect(() => {
    if (!token || !currentUser) return;

    async function load() {
      setLoading(true);
      try {
        const serverPlan = await fetchTodayPlan();
        const serverRecords = await fetchRecords();

        // Миграция из localStorage — ТОЛЬКО для представителей (role_id=3)
        if (
          currentUser.role_id === 3 &&
          serverRecords.length === 0 &&
          !serverPlan
        ) {
          const localPlan = loadPlan();
          const localRecords = loadRecords();
          if (localPlan || localRecords.length > 0) {
            await apiImport(localPlan, localRecords);
            message.info('📦 Старые данные перенесены на сервер');
            const p = await fetchTodayPlan();
            const r = await fetchRecords();
            setPlan(p);
            setRecords(r);
            setShowStartScreen(p === null);
            setLoading(false);
            return;
          }
        }

        setPlan(serverPlan);
        setRecords(serverRecords);

        // Маршрутизация по ролям
        if (currentUser.role_id === 1) {
          // Админ → сразу в админку
          setShowStartScreen(false);
          setScreen('admin');
        } else if (currentUser.role_id === 2) {
          // Руководитель → на главную
          setShowStartScreen(false);
          setScreen('home');
        } else {
          // Представитель → стартовая или главная
          setShowStartScreen(serverPlan === null);
        }
      } catch (err) {
        console.error('Ошибка загрузки:', err);
        message.error('Не удалось загрузить данные с сервера');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [token, currentUser]);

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
    setScreen('home');
    setCurrentTab('home');
    setCurrentActivity(null);
  };

  const handleActivityClick = (activity: Activity) => {
    setCurrentActivity(activity);
    setScreen('activity');
  };

  const handleBack = () => {
    setScreen('home');
    setCurrentActivity(null);
  };

  const handleSaveRecord = async (record: MeetingRecord) => {
    setRecords((prev) => [...prev, record]);
    await apiSaveRecord(record);
    message.success('✅ Встреча сохранена на сервере');
  };

  const handleSavePlan = async (newPlan: DailyPlan) => {
    setPlan(newPlan);
    setShowStartScreen(false);
    setScreen('home');
    setCurrentTab('home');
    setCurrentActivity(null);
    await apiSavePlan(newPlan);
    message.success('✅ План дня сохранён на сервере');
  };

  const handleClearAll = async () => {
    setRecords([]);
    setPlan(null);
    setShowStartScreen(true);
    await apiClearAll();
    localStorage.removeItem('ozon_calc_records');
    localStorage.removeItem('ozon_calc_plan');
    message.success('Данные очищены');
  };

  const handleTabChange = (tab: 'home' | 'report' | 'profile') => {
    setCurrentTab(tab);
    setScreen('home');
    setCurrentActivity(null);
  };

  const goToStartScreen = () => setShowStartScreen(true);

  const goToHomeScreen = () => {
    setShowStartScreen(false);
    setCurrentTab('home');
    setScreen('home');
    setCurrentActivity(null);
  };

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

      <span style={{ color: '#a0a0b0', fontSize: 12 }}>
        👤 {currentUser.full_name}
      </span>

      {currentUser.role_id === 2 && (
        <Button
          onClick={() => setScreen('leader')}
          style={{ ...arrowBtnStyle, padding: '0 0 0 12px', color: '#8b5cf6' }}
        >
          👥 Команда
        </Button>
      )}

      {currentUser.role_id === 1 && (
        <Button
          onClick={() => setScreen('admin')}
          style={{ ...arrowBtnStyle, padding: '0 0 0 12px', color: '#ef4444' }}
        >
          ⚙️ Админ
        </Button>
      )}

      <div style={{ flex: 1 }} />

      <Button
        onClick={goToHomeScreen}
        style={{ ...arrowBtnStyle, padding: '0 0 0 12px' }}
      >
        На главную
        <ArrowRightOutlined style={{ marginLeft: 4 }} />
      </Button>

      <Button
        icon={<LogoutOutlined />}
        onClick={handleLogout}
        style={{ ...arrowBtnStyle, color: '#ef4444', padding: '0 0 0 12px' }}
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

  if (screen === 'leader') {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f23', position: 'relative' }}>
        <NavArrows />
        <div style={{ paddingTop: 50 }}>
          <LeaderScreen onBack={() => setScreen('home')} />
        </div>
      </div>
    );
  }

  if (screen === 'admin') {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f23', position: 'relative' }}>
        <NavArrows />
        <div style={{ paddingTop: 50 }}>
          <AdminScreen onBack={() => setScreen('home')} />
        </div>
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