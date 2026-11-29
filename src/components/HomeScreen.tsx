import { useState } from 'react';
import { Card, Typography, Row, Col, Space, Tag, Button, InputNumber, Progress, Modal, message } from 'antd';
import {
  CreditCardOutlined,
  RiseOutlined,
  BankOutlined,
  FundOutlined,
  DownloadOutlined,
  DeleteOutlined,
  HistoryOutlined,
  UserOutlined,
  BankFilled,
} from '@ant-design/icons';
import { MeetingRecord, Activity, DailyPlan } from '../types';
import { ACTIVITIES } from '../data/activities';
import { exportToCSV, exportToJSON, exportToTXT, exportToPDF } from '../utils/export';

const { Title, Text } = Typography;

const ICON_MAP: Record<string, React.ReactNode> = {
  CreditCardOutlined: <CreditCardOutlined style={{ fontSize: 32 }} />,
  RiseOutlined: <RiseOutlined style={{ fontSize: 32 }} />,
  BankOutlined: <BankOutlined style={{ fontSize: 32 }} />,
  FundOutlined: <FundOutlined style={{ fontSize: 32 }} />,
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
  const [physInput, setPhysInput] = useState<number | null>(plan?.assignedPhys ?? null);
  const [jurInput, setJurInput] = useState<number | null>(plan?.assignedJur ?? null);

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

  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';

  const grandTotal = totalsByActivity.reduce((sum, a) => sum + a.total, 0);

  const handleSavePlan = () => {
    const phys = physInput ?? 0;
    const jur = jurInput ?? 0;
    if (phys <= 0 && jur <= 0) {
      message.warning('Введите количество встреч');
      return;
    }
    onSavePlan({
      date: todayKey,
      assignedPhys: phys,
      assignedJur: jur,
    });
    message.success(`План сохранён: ${phys} физ + ${jur} юр = ${phys + jur} всего`);
  };

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', paddingBottom: 80 }}>
      <Card style={{ marginBottom: 16, background: '#1e1e3a', color: '#fff', border: 'none' }}>
        <Title level={3} style={{ margin: 0, color: '#fff', textAlign: 'center' }}>
          Калькулятор ЗП
        </Title>
        <Text style={{ color: '#a0a0b0', display: 'block', textAlign: 'center' }}>
          Ozon Bank • {new Date().toLocaleDateString('ru-RU')}
        </Text>
      </Card>

      <Card style={{ marginBottom: 16, background: '#1e1e3a', border: 'none' }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          📅 План на сегодня
        </Title>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <Text style={{ color: '#a0a0b0', display: 'block', marginBottom: 4 }}>
                <UserOutlined /> Физ лица
              </Text>
              <InputNumber
                min={0}
                value={physInput}
                onChange={setPhysInput}
                style={{ width: '100%', height: 48, fontSize: 18 }}
                placeholder="0"
              />
            </div>
            <div style={{ flex: 1 }}>
              <Text style={{ color: '#a0a0b0', display: 'block', marginBottom: 4 }}>
                <BankFilled /> Юр лица
              </Text>
              <InputNumber
                min={0}
                value={jurInput}
                onChange={setJurInput}
                style={{ width: '100%', height: 48, fontSize: 18 }}
                placeholder="0"
              />
            </div>
          </div>
          <Button
            type="primary"
            onClick={handleSavePlan}
            style={{ height: 48, fontSize: 16, background: '#2563eb', border: 'none' }}
          >
            Сохранить план
          </Button>
          {assignedTotal > 0 && (
            <Text style={{ color: '#a0a0b0', textAlign: 'center', display: 'block' }}>
              Назначено: {assignedPhys} физ + {assignedJur} юр = {assignedTotal}
            </Text>
          )}
        </Space>
      </Card>

      {assignedTotal > 0 && (
        <Card style={{ marginBottom: 16, background: '#1e1e3a', border: 'none' }}>
          <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
            📊 Прогресс дня
          </Title>
          <Progress
            percent={Math.round(progress)}
            strokeColor="#2563eb"
            trailColor="#3a3a5a"
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: '#a0a0b0' }}>Проведено:</Text>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>
              {completedTotal} / {assignedTotal}
            </Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: '#a0a0b0' }}>Осталось:</Text>
            <Text style={{ color: '#fa8c16', fontWeight: 'bold' }}>{remaining}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: '#a0a0b0' }}>CR физ:</Text>
            <Text style={{ color: completedPhys === assignedPhys && assignedPhys > 0 ? '#52c41a' : '#fff' }}>
              {crPhys}% ({completedPhys}/{assignedPhys})
            </Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: '#a0a0b0' }}>CR юр:</Text>
            <Text style={{ color: completedJur === assignedJur && assignedJur > 0 ? '#52c41a' : '#fff' }}>
              {crJur}% ({completedJur}/{assignedJur})
            </Text>
          </div>
          <div style={{ borderTop: '1px solid #3a3a5a', paddingTop: 12, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text style={{ color: '#a0a0b0', fontSize: 16 }}>Заработано:</Text>
              <Text style={{ color: '#52c41a', fontSize: 20, fontWeight: 'bold' }}>
                {grandTotal.toLocaleString('ru-RU')} ₽
              </Text>
            </div>
          </div>
        </Card>
      )}

      <Row gutter={[12, 12]}>
        {totalsByActivity.map((act) => (
          <Col xs={12} key={act.key}>
            <Card
              hoverable
              onClick={() => onActivityClick(act)}
              style={{
                background: '#1e1e3a',
                border: 'none',
                borderLeft: `4px solid ${act.color}`,
                height: '100%',
              }}
              bodyStyle={{ padding: 12 }}
            >
              <div style={{ color: act.color, marginBottom: 8 }}>{ICON_MAP[act.icon]}</div>
              <Title level={5} style={{ margin: '0 0 4px 0', color: '#fff' }}>
                {act.name}
              </Title>
              <Tag color={act.clientType === 'phys' ? 'blue' : 'orange'} style={{ marginBottom: 8 }}>
                {act.clientType === 'phys' ? 'Физ' : 'Юр'}
              </Tag>
              <div>
                <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Встреч: {act.meetingsCount}</Text>
              </div>
              <div>
                <Text strong style={{ color: act.color, fontSize: 16 }}>
                  {act.total.toLocaleString('ru-RU')} ₽
                </Text>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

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
          padding: '12px 0',
          zIndex: 100,
        }}
      >
        <Button
          type={currentTab === 'home' ? 'primary' : 'text'}
          onClick={() => onTabChange('home')}
          style={{ color: currentTab === 'home' ? '#fff' : '#a0a0b0' }}
        >
          🏠 Главная
        </Button>
        <Button
          type={currentTab === 'report' ? 'primary' : 'text'}
          onClick={() => onTabChange('report')}
          style={{ color: currentTab === 'report' ? '#fff' : '#a0a0b0' }}
        >
          📊 Отчёт
        </Button>
        <Button
          type={currentTab === 'profile' ? 'primary' : 'text'}
          onClick={() => onTabChange('profile')}
          style={{ color: currentTab === 'profile' ? '#fff' : '#a0a0b0' }}
        >
          👤 Профиль
        </Button>
      </div>
    </div>
  );
}