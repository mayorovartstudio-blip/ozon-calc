import { Card, Typography, Button, Modal, message, Empty, Tag } from 'antd';
import { DeleteOutlined, CalendarOutlined, TrophyOutlined } from '@ant-design/icons';
import { MeetingRecord } from '../types';
import { formatDateShort } from '../utils/export';

const { Title, Text } = Typography;

interface ProfileScreenProps {
  records: MeetingRecord[];
  onClearAll: () => void;
  onTabChange: (tab: 'home' | 'report' | 'profile') => void;
  currentTab: 'home' | 'report' | 'profile';
}

export default function ProfileScreen({ records, onClearAll, onTabChange, currentTab }: ProfileScreenProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const currentMonth = todayKey.slice(0, 7);

  const monthRecords = records.filter((r) => r.date.slice(0, 7) === currentMonth);
  const monthTotal = monthRecords.reduce((sum, r) => sum + r.total, 0);
  const monthMeetings = monthRecords.length;

  const daysMap = new Map<string, { records: MeetingRecord[]; total: number }>();
  records.forEach((r) => {
    const day = r.date.slice(0, 10);
    if (!daysMap.has(day)) daysMap.set(day, { records: [], total: 0 });
    const entry = daysMap.get(day)!;
    entry.records.push(r);
    entry.total += r.total;
  });

  const sortedDays = Array.from(daysMap.entries()).sort((a, b) => b[0].localeCompare(a[0]));

  const handleClear = () => {
    Modal.confirm({
      title: 'Очистить все данные?',
      content: 'Все встречи и статистика будут удалены без возможности восстановления.',
      okText: 'Да, очистить',
      cancelText: 'Отмена',
      okButtonProps: { danger: true },
      onOk: () => {
        onClearAll();
        message.success('Данные очищены');
      },
    });
  };

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', paddingBottom: 80 }}>
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 64, marginBottom: 8 }}>👤</div>
          <Title level={3} style={{ margin: 0, color: '#fff' }}>
            Майоров Пётр
          </Title>
          <Text style={{ color: '#a0a0b0' }}>Представитель Ozon Bank</Text>
        </div>
      </Card>

      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          <TrophyOutlined /> Статистика месяца
        </Title>
        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 'bold', color: '#2563eb' }}>{monthMeetings}</div>
            <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Встреч</Text>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 'bold', color: '#52c41a' }}>
              {monthTotal.toLocaleString('ru-RU')}
            </div>
            <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Заработано, ₽</Text>
          </div>
        </div>
      </Card>

      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          <CalendarOutlined /> История по дням
        </Title>
        {sortedDays.length === 0 ? (
          <Empty description="Нет данных" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          sortedDays.map(([day, data]) => (
            <Card
              key={day}
              style={{
                background: '#0f0f23',
                border: 'none',
                marginBottom: 8,
              }}
              bodyStyle={{ padding: 12 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>{formatDateShort(day + 'T00:00:00')}</Text>
                <Tag color="green">{data.records.length} встреч</Tag>
              </div>
              {data.records.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    padding: '6px 8px',
                    background: '#1e1e3a',
                    borderRadius: 6,
                    marginBottom: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#a0a0b0', fontSize: 12 }}>
                      {rec.activityName} {rec.meetingId && `• ID: ${rec.meetingId}`}
                    </Text>
                    <Text style={{ color: '#52c41a', fontSize: 12, fontWeight: 'bold' }}>
                      {rec.total.toLocaleString('ru-RU')} ₽
                    </Text>
                  </div>
                </div>
              ))}
              <div style={{ borderTop: '1px solid #3a3a5a', marginTop: 8, paddingTop: 8, textAlign: 'right' }}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                  Итого за день: {data.total.toLocaleString('ru-RU')} ₽
                </Text>
              </div>
            </Card>
          ))
        )}
      </Card>

      <Card style={{ background: '#1e1e3a', border: 'none' }}>
        <Title level={4} style={{ color: '#fff', margin: '0 0 12px 0' }}>
          Настройки
        </Title>
        <Button
          danger
          block
          size="large"
          icon={<DeleteOutlined />}
          onClick={handleClear}
          disabled={records.length === 0}
          style={{ height: 48, fontSize: 16 }}
        >
          Очистить все данные
        </Button>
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