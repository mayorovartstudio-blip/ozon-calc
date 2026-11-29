import { Card, Typography, Space, Button, Tag, Empty } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { MeetingRecord, DailyPlan } from '../types';
import { ACTIVITIES } from '../data/activities';
import { exportToPDF, exportToTXT, exportToCSV, exportToJSON, formatDate } from '../utils/export';

const { Title, Text } = Typography;

interface ReportScreenProps {
  records: MeetingRecord[];
  plan: DailyPlan | null;
  onTabChange: (tab: 'home' | 'report' | 'profile') => void;
  currentTab: 'home' | 'report' | 'profile';
}

export default function ReportScreen({ records, plan, onTabChange, currentTab }: ReportScreenProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.date.slice(0, 10) === todayKey);

  const stats = ACTIVITIES.map((act) => {
    const actRecords = todayRecords.filter((r) => r.activityKey === act.key);
    const total = actRecords.reduce((sum, r) => sum + r.total, 0);
    return { ...act, records: actRecords, total };
  });

  const completedPhys = stats.filter((s) => s.clientType === 'phys').reduce((sum, s) => sum + s.records.length, 0);
  const completedJur = stats.filter((s) => s.clientType === 'jur').reduce((sum, s) => sum + s.records.length, 0);
  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const failedPhys = Math.max(0, assignedPhys - completedPhys);
  const failedJur = Math.max(0, assignedJur - completedJur);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';
  const grandTotal = stats.reduce((sum, s) => sum + s.total, 0);

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', paddingBottom: 80 }}>
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0, color: '#fff', textAlign: 'center' }}>
          📊 Отчёт за сегодня
        </Title>
        <Text style={{ color: '#a0a0b0', display: 'block', textAlign: 'center' }}>
          {new Date().toLocaleDateString('ru-RU')}
        </Text>
      </Card>

      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          Воронка дня
        </Title>
        <Space direction="vertical" style={{ width: '100%' }} size={8}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Назначено физ:</Text>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>{assignedPhys}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Назначено юр:</Text>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>{assignedJur}</Text>
          </div>
          <div style={{ borderTop: '1px solid #3a3a5a', margin: '8px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Успешных физ:</Text>
            <Text style={{ color: '#52c41a', fontWeight: 'bold' }}>{completedPhys}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Успешных юр:</Text>
            <Text style={{ color: '#52c41a', fontWeight: 'bold' }}>{completedJur}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Не успешных физ:</Text>
            <Text style={{ color: '#ef4444', fontWeight: 'bold' }}>{failedPhys}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>Не успешных юр:</Text>
            <Text style={{ color: '#ef4444', fontWeight: 'bold' }}>{failedJur}</Text>
          </div>
          <div style={{ borderTop: '1px solid #3a3a5a', margin: '8px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>CR физ:</Text>
            <Tag color={Number(crPhys) >= 70 ? 'green' : 'red'}>{crPhys}%</Tag>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ color: '#a0a0b0' }}>CR юр:</Text>
            <Tag color={Number(crJur) >= 70 ? 'green' : 'red'}>{crJur}%</Tag>
          </div>
          <div style={{ borderTop: '1px solid #3a3a5a', margin: '8px 0', paddingTop: 12, textAlign: 'center' }}>
            <Text style={{ color: '#a0a0b0', fontSize: 14 }}>Заработано:</Text>
            <div>
              <Text style={{ color: '#52c41a', fontSize: 28, fontWeight: 'bold' }}>
                {grandTotal.toLocaleString('ru-RU')} ₽
              </Text>
            </div>
          </div>
        </Space>
      </Card>

      {stats.map((s) => (
        <Card
          key={s.key}
          style={{ background: '#1e1e3a', border: 'none', marginBottom: 12, borderLeft: `4px solid ${s.color}` }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>{s.name}</Text>
            <Tag color={s.clientType === 'phys' ? 'blue' : 'orange'}>
              {s.clientType === 'phys' ? 'Физ' : 'Юр'}
            </Tag>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: '#a0a0b0' }}>Встреч: {s.records.length}</Text>
            <Text style={{ color: s.color, fontWeight: 'bold' }}>
              {s.total.toLocaleString('ru-RU')} ₽
            </Text>
          </div>
          {s.records.length === 0 ? (
            <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Нет встреч</Text>
          ) : (
            s.records.map((rec) => (
              <div
                key={rec.id}
                style={{
                  background: '#0f0f23',
                  padding: 8,
                  borderRadius: 8,
                  marginBottom: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ color: '#fff', fontSize: 12 }}>
                    ID: {rec.meetingId || '—'}
                  </Text>
                  <Text style={{ color: '#a0a0b0', fontSize: 12 }}>
                    {formatDate(rec.date).split(',')[1]?.trim() || ''}
                  </Text>
                </div>
                {rec.details.map((d, i) => (
                  <div key={i} style={{ color: '#a0a0b0', fontSize: 12 }}>
                    • {d.name}: {d.count} × {d.rate} ₽ = {d.amount.toLocaleString('ru-RU')} ₽
                  </div>
                ))}
              </div>
            ))
          )}
        </Card>
      ))}

      <Card style={{ background: '#1e1e3a', border: 'none' }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          Экспорт отчёта
        </Title>
        <Space direction="vertical" style={{ width: '100%' }} size={8}>
          <Button
            block
            size="large"
            icon={<DownloadOutlined />}
            onClick={() => exportToPDF(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#2563eb', color: '#fff', border: 'none', height: 48 }}
          >
            Скачать PDF
          </Button>
          <Button
            block
            size="large"
            icon={<DownloadOutlined />}
            onClick={() => exportToTXT(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 48 }}
          >
            Скачать TXT
          </Button>
          <Button
            block
            size="large"
            icon={<DownloadOutlined />}
            onClick={() => exportToCSV(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 48 }}
          >
            Скачать CSV (Excel)
          </Button>
          <Button
            block
            size="large"
            icon={<DownloadOutlined />}
            onClick={() => exportToJSON(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 48 }}
          >
            Скачать JSON
          </Button>
        </Space>
      </Card>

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
        <Button type={currentTab === 'home' ? 'primary' : 'text'} onClick={() => onTabChange('home')} style={{ color: currentTab === 'home' ? '#fff' : '#a0a0b0' }}>
          🏠 Главная
        </Button>
        <Button type={currentTab === 'report' ? 'primary' : 'text'} onClick={() => onTabChange('report')} style={{ color: currentTab === 'report' ? '#fff' : '#a0a0b0' }}>
          📊 Отчёт
        </Button>
        <Button type={currentTab === 'profile' ? 'primary' : 'text'} onClick={() => onTabChange('profile')} style={{ color: currentTab === 'profile' ? '#fff' : '#a0a0b0' }}>
          👤 Профиль
        </Button>
      </div>
    </div>
  );
}