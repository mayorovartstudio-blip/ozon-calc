import { useState } from 'react';
import { Card, Typography, Button, Tag, Modal, InputNumber } from 'antd';
import {
  CreditCardOutlined,
  RiseOutlined,
  BankOutlined,
  FundOutlined,
  UserOutlined,
  BankFilled,
  EditOutlined,
} from '@ant-design/icons';
import { MeetingRecord, Activity, DailyPlan } from '../types';
import { ACTIVITIES } from '../data/activities';

const { Title, Text } = Typography;

const ICON_MAP: Record<string, React.ReactNode> = {
  CreditCardOutlined: <CreditCardOutlined />,
  RiseOutlined: <RiseOutlined />,
  BankOutlined: <BankOutlined />,
  FundOutlined: <FundOutlined />,
};

interface HomeScreenProps {
  records: MeetingRecord[];
  plan: DailyPlan | null;
  onSavePlan: (plan: DailyPlan) => void;
  onActivityClick: (activity: Activity) => void;
  onClearAll: () => void;
  onTabChange: (tab: 'home' | 'report' | 'profile') => void;
  currentTab: 'home' | 'report' | 'profile';
}

export default function HomeScreen({
  records,
  plan,
  onSavePlan,
  onActivityClick,
  onClearAll,
  onTabChange,
  currentTab,
}: HomeScreenProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.date.slice(0, 10) === todayKey);

  const totalsByActivity = ACTIVITIES.map((act) => {
    const actRecords = todayRecords.filter((r) => r.activityKey === act.key);
    const total = actRecords.reduce((sum, r) => sum + r.total, 0);
    const meetingsCount = actRecords.length;
    return { ...act, total, meetingsCount };
  });

  const completedPhys = totalsByActivity.filter((a) => a.clientType === 'phys').reduce((sum, a) => sum + a.meetingsCount, 0);
  const completedJur = totalsByActivity.filter((a) => a.clientType === 'jur').reduce((sum, a) => sum + a.meetingsCount, 0);
  const completedTotal = completedPhys + completedJur;

  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const assignedTotal = assignedPhys + assignedJur;
  const remaining = Math.max(0, assignedTotal - completedTotal);
  const progress = assignedTotal > 0 ? Math.min(100, (completedTotal / assignedTotal) * 100) : 0;
  const progressPhys = assignedPhys > 0 ? Math.min(100, (completedPhys / assignedPhys) * 100) : 0;
  const progressJur = assignedJur > 0 ? Math.min(100, (completedJur / assignedJur) * 100) : 0;

  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';

  const grandTotal = totalsByActivity.reduce((sum, a) => sum + a.total, 0);

  // Модалки для ввода плана
  const [physModalOpen, setPhysModalOpen] = useState(false);
  const [jurModalOpen, setJurModalOpen] = useState(false);
  const [physValue, setPhysValue] = useState<number>(assignedPhys);
  const [jurValue, setJurValue] = useState<number>(assignedJur);

  const handleSavePhys = () => {
    onSavePlan({ date: todayKey, assignedPhys: physValue, assignedJur: assignedJur });
    setPhysModalOpen(false);
  };

  const handleSaveJur = () => {
    onSavePlan({ date: todayKey, assignedPhys: assignedPhys, assignedJur: jurValue });
    setJurModalOpen(false);
  };

  const openPhysModal = () => {
    setPhysValue(assignedPhys);
    setPhysModalOpen(true);
  };

  const openJurModal = () => {
    setJurValue(assignedJur);
    setJurModalOpen(true);
  };

  return (
    <div style={{ padding: 12, maxWidth: 480, margin: '0 auto', paddingBottom: 70 }}>

      {/* Карточка "Физ лица" — ввод плана */}
      <Card
        hoverable
        onClick={openPhysModal}
        style={{
          background: '#1e1e3a',
          border: 'none',
          borderLeft: '3px solid #2563eb',
          marginBottom: 6,
        }}
        bodyStyle={{ padding: '10px 12px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <div style={{ color: '#2563eb', fontSize: 18, marginRight: 10 }}>
              <UserOutlined />
            </div>
            <div>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: 'bold', display: 'block' }}>
                Физ лица
              </Text>
              <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '16px', background: '#1a3a5a', color: '#5ba3d9', border: 'none' }}>
                  План
                </Tag>
                <Text style={{ color: '#a0a0b0', fontSize: 10 }}>
                  {completedPhys} из {assignedPhys}
                </Text>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text style={{ color: '#2563eb', fontSize: 20, fontWeight: 'bold', display: 'block' }}>
              {assignedPhys}
            </Text>
            <EditOutlined style={{ color: '#a0a0b0', fontSize: 10 }} />
          </div>
        </div>
      </Card>

      {/* Карточка "Юр лица" — ввод плана */}
      <Card
        hoverable
        onClick={openJurModal}
        style={{
          background: '#1e1e3a',
          border: 'none',
          borderLeft: '3px solid #fa8c16',
          marginBottom: 6,
        }}
        bodyStyle={{ padding: '10px 12px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <div style={{ color: '#fa8c16', fontSize: 18, marginRight: 10 }}>
              <BankFilled />
            </div>
            <div>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: 'bold', display: 'block' }}>
                Юр лица
              </Text>
              <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '16px', background: '#3a2a1a', color: '#d9a05b', border: 'none' }}>
                  План
                </Tag>
                <Text style={{ color: '#a0a0b0', fontSize: 10 }}>
                  {completedJur} из {assignedJur}
                </Text>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text style={{ color: '#fa8c16', fontSize: 20, fontWeight: 'bold', display: 'block' }}>
              {assignedJur}
            </Text>
            <EditOutlined style={{ color: '#a0a0b0', fontSize: 10 }} />
          </div>
        </div>
      </Card>

      {/* LED-ТАБЛО */}
      {assignedTotal > 0 && (
        <div className="scoreboard-container" style={{ marginBottom: 10 }}>
          <div className="scoreboard-main">
            <div className="led-value">{completedTotal}/{assignedTotal}</div>
            <div className="led-label">Всего</div>
            <div className="led-progress">
              <div className="led-progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="scoreboard-sides">
            <div className="scoreboard-side">
              <div className="led-value">{completedPhys}/{assignedPhys}</div>
              <div className="led-label">
                <span className="led-icon">👤</span> Физ
              </div>
              <div className="led-progress">
                <div className="led-progress-fill" style={{ width: `${progressPhys}%` }} />
              </div>
              <div className="led-cr">CR {crPhys}%</div>
            </div>
            <div className="scoreboard-side">
              <div className="led-value">{completedJur}/{assignedJur}</div>
              <div className="led-label">
                <span className="led-icon">💼</span> Юр
              </div>
              <div className="led-progress">
                <div className="led-progress-fill" style={{ width: `${progressJur}%` }} />
              </div>
              <div className="led-cr">CR {crJur}%</div>
            </div>
          </div>

          <div className="led-earned">
            <div className="led-earned-label">Заработано</div>
            <div className="led-earned-value">{grandTotal.toLocaleString('ru-RU')} ₽</div>
          </div>
        </div>
      )}

      {/* Активности — продолговатые */}
      {totalsByActivity.map((act) => (
        <Card
          key={act.key}
          hoverable
          onClick={() => onActivityClick(act)}
          style={{
            background: '#1e1e3a',
            border: 'none',
            borderLeft: `3px solid ${act.color}`,
            marginBottom: 6,
          }}
          bodyStyle={{ padding: '8px 12px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ color: act.color, fontSize: 18, marginRight: 10 }}>
                {ICON_MAP[act.icon]}
              </div>
              <div>
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: 'bold', display: 'block' }}>
                  {act.name}
                </Text>
                <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                  <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '16px', background: act.clientType === 'phys' ? '#1a3a5a' : '#3a2a1a', color: act.clientType === 'phys' ? '#5ba3d9' : '#d9a05b', border: 'none' }}>
                    {act.clientType === 'phys' ? 'Физ' : 'Юр'}
                  </Tag>
                  <Text style={{ color: '#a0a0b0', fontSize: 10 }}>
                    {act.meetingsCount} встр.
                  </Text>
                </div>
              </div>
            </div>
            <Text style={{ color: act.color, fontSize: 16, fontWeight: 'bold' }}>
              {act.total > 0 ? `${act.total.toLocaleString('ru-RU')} ₽` : '—'}
            </Text>
          </div>
        </Card>
      ))}

      {/* Модалка ввода Физ */}
      <Modal
        open={physModalOpen}
        onCancel={() => setPhysModalOpen(false)}
        onOk={handleSavePhys}
        title="План по физ. лицам"
        okText="Сохранить"
        cancelText="Отмена"
        style={{ top: 100 }}
      >
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Text style={{ color: '#a0a0b0', display: 'block', marginBottom: 12 }}>
            Количество встреч с физ. лицами на сегодня
          </Text>
          <InputNumber
            min={0}
            max={100}
            size="large"
            value={physValue}
            onChange={(v) => setPhysValue(v ?? 0)}
            style={{ width: '100%', height: 48, fontSize: 24, textAlign: 'center' }}
          />
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-around' }}>
            <Button onClick={() => setPhysValue(Math.max(0, physValue - 1))}>−1</Button>
            <Button onClick={() => setPhysValue(physValue + 1)}>+1</Button>
          </div>
        </div>
      </Modal>

      {/* Модалка ввода Юр */}
      <Modal
        open={jurModalOpen}
        onCancel={() => setJurModalOpen(false)}
        onOk={handleSaveJur}
        title="План по юр. лицам"
        okText="Сохранить"
        cancelText="Отмена"
        style={{ top: 100 }}
      >
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Text style={{ color: '#a0a0b0', display: 'block', marginBottom: 12 }}>
            Количество встреч с юр. лицами на сегодня
          </Text>
          <InputNumber
            min={0}
            max={100}
            size="large"
            value={jurValue}
            onChange={(v) => setJurValue(v ?? 0)}
            style={{ width: '100%', height: 48, fontSize: 24, textAlign: 'center' }}
          />
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-around' }}>
            <Button onClick={() => setJurValue(Math.max(0, jurValue - 1))}>−1</Button>
            <Button onClick={() => setJurValue(jurValue + 1)}>+1</Button>
          </div>
        </div>
      </Modal>

      {/* Таб-бар */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: '#1e1e3a',
          borderTop: '1px solid #3a3a5a',
          display: 'flex',
          justifyContent: 'space-around',
          padding: '10px 0',
          zIndex: 100,
        }}
      >
        <Button
          type={currentTab === 'home' ? 'primary' : 'text'}
          onClick={() => onTabChange('home')}
          style={{ color: currentTab === 'home' ? '#fff' : '#a0a0b0', background: 'transparent' }}
        >
          🏠 Главная
        </Button>
        <Button
          type={currentTab === 'report' ? 'primary' : 'text'}
          onClick={() => onTabChange('report')}
          style={{ color: currentTab === 'report' ? '#fff' : '#a0a0b0', background: 'transparent' }}
        >
          📊 Отчёт
        </Button>
        <Button
          type={currentTab === 'profile' ? 'primary' : 'text'}
          onClick={() => onTabChange('profile')}
          style={{ color: currentTab === 'profile' ? '#fff' : '#a0a0b0', background: 'transparent' }}
        >
          👤 Профиль
        </Button>
      </div>
    </div>
  );
}