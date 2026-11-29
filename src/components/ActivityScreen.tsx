import { useState } from 'react';
import { Card, Typography, Space, Button, InputNumber, Input, Tag, message } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { Activity, MeetingRecord } from '../types';

const { Title, Text } = Typography;

interface ActivityScreenProps {
  activity: Activity;
  onSaveRecord: (record: MeetingRecord) => void;
  onBack: () => void;
}

export default function ActivityScreen({ activity, onSaveRecord, onBack }: ActivityScreenProps) {
  const [meetingId, setMeetingId] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const total = activity.subActivities.reduce(
    (sum, sa) => sum + (counts[sa.key] || 0) * sa.rate,
    0
  );

  const hasValues = Object.values(counts).some((v) => v > 0);

  const handleSave = () => {
    if (!hasValues) {
      message.warning('Введите хотя бы одну продажу');
      return;
    }

    const details = activity.subActivities
      .filter((sa) => (counts[sa.key] || 0) > 0)
      .map((sa) => ({
        name: sa.name,
        count: counts[sa.key] || 0,
        rate: sa.rate,
        amount: (counts[sa.key] || 0) * sa.rate,
      }));

    const newRecord: MeetingRecord = {
      id: Date.now().toString(),
      meetingId: meetingId.trim(),
      activityKey: activity.key,
      activityName: activity.name,
      date: new Date().toISOString(),
      counts: { ...counts },
      total,
      details,
    };

    onSaveRecord(newRecord);
    message.success(`✅ Встреча ${meetingId || 'без ID'} сохранена!`);
    onBack();
  };

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', paddingBottom: 80 }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
        style={{ marginBottom: 16, background: 'transparent', color: '#fff', border: '1px solid #3a3a5a' }}
      >
        Назад
      </Button>

      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Space>
          <div style={{ color: activity.color, fontSize: 32 }}>●</div>
          <div>
            <Title level={3} style={{ margin: 0, color: '#fff' }}>
              {activity.name}
            </Title>
            <Text style={{ color: '#a0a0b0' }}>{activity.description}</Text>
          </div>
        </Space>
      </Card>

      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 16 }}>
        <Text style={{ color: '#a0a0b0', display: 'block', marginBottom: 8 }}>
          ID встречи
        </Text>
        <Input
          value={meetingId}
          onChange={(e) => setMeetingId(e.target.value)}
          placeholder="Например: ABC-123"
          style={{ height: 48, fontSize: 16, background: '#0f0f23', color: '#fff', border: '1px solid #3a3a5a' }}
        />
      </Card>

      <Title level={4} style={{ color: '#fff', marginBottom: 12 }}>
        Под-активности
      </Title>

      {activity.subActivities.map((sa) => (
        <Card
          key={sa.key}
          style={{
            background: '#1e1e3a',
            border: 'none',
            marginBottom: 8,
          }}
          bodyStyle={{ padding: 12 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
              {sa.name}
            </Text>
            <Tag style={{ background: activity.color, color: '#fff', border: 'none' }}>
              {sa.rate} ₽
            </Tag>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#a0a0b0' }}>Количество:</Text>
            <InputNumber
              min={0}
              value={counts[sa.key] || 0}
              onChange={(value) => setCounts({ ...counts, [sa.key]: value || 0 })}
              style={{ width: 100, height: 40 }}
            />
          </div>
          {(counts[sa.key] || 0) > 0 && (
            <div style={{ marginTop: 8, textAlign: 'right' }}>
              <Text style={{ color: activity.color, fontWeight: 'bold' }}>
                Сумма: {((counts[sa.key] || 0) * sa.rate).toLocaleString('ru-RU')} ₽
              </Text>
            </div>
          )}
        </Card>
      ))}

      {hasValues && (
        <Card style={{ background: '#1e1e3a', border: 'none', marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 18 }}>Итого:</Text>
            <Text style={{ color: activity.color, fontSize: 24, fontWeight: 'bold' }}>
              {total.toLocaleString('ru-RU')} ₽
            </Text>
          </div>
        </Card>
      )}

      <Button
        type="primary"
        size="large"
        icon={<SaveOutlined />}
        onClick={handleSave}
        disabled={!hasValues}
        style={{
          width: '100%',
          height: 56,
          fontSize: 18,
          marginTop: 16,
          background: '#2563eb',
          border: 'none',
        }}
      >
        Сохранить встречу
      </Button>
    </div>
  );
}