import { useState, useEffect } from 'react';
import { Card, Typography, Spin, Empty, Button } from 'antd';
import {
  TeamOutlined,
  DollarOutlined,
  CalendarOutlined,
  ArrowLeftOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { MeetingRecord } from '../types';

const { Title, Text } = Typography;

const API_URL = 'http://localhost:3001';

interface Member {
  id: number;
  full_name: string;
  email: string;
  role_id: number;
  group_id: number;
  role_name: string;
}

interface MemberStats {
  id: number;
  full_name: string;
  meetings_count: number;
  revenue: string;
}

interface LeaderScreenProps {
  onBack: () => void;
}

export default function LeaderScreen({ onBack }: LeaderScreenProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [memberStats, setMemberStats] = useState<MemberStats[]>([]);
  const [totalMeetings, setTotalMeetings] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [activeMembers, setActiveMembers] = useState(0);
  const [selectedMember, setSelectedMember] = useState<number | null>(null);
  const [memberDetails, setMemberDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const authHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // Получаем список представителей
      const teamRes = await fetch(`${API_URL}/leader/team`, {
        headers: authHeaders(),
      });
      const teamData = await teamRes.json();
      setMembers(teamData.members || []);

      // Получаем статистику по группе
      const statsRes = await fetch(`${API_URL}/leader/stats/today`, {
        headers: authHeaders(),
      });
      const statsData = await statsRes.json();

      if (statsData.success) {
        setTotalMeetings(Number(statsData.stats.total_meetings) || 0);
        setTotalRevenue(Number(statsData.stats.total_revenue) || 0);
        setActiveMembers(Number(statsData.stats.active_members) || 0);
        setMemberStats(statsData.members || []);
      }
    } catch (err) {
      console.error('Ошибка загрузки данных руководителя:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMemberDetails = async (memberId: number) => {
    try {
      const res = await fetch(`${API_URL}/leader/member/${memberId}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setMemberDetails(data);
        setSelectedMember(memberId);
      }
    } catch (err) {
      console.error('Ошибка загрузки детализации:', err);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <div style={{ marginTop: 20, color: '#a0a0b0' }}>Загрузка...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 800, margin: '0 auto' }}>
      {/* Кнопка назад */}
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
        style={{
          background: 'transparent',
          color: '#a0a0b0',
          border: 'none',
          marginBottom: 20,
        }}
      >
        На главную
      </Button>

      {/* Заголовок */}
      <Title level={3} style={{ color: '#fff', marginBottom: 24 }}>
        <TeamOutlined style={{ marginRight: 12 }} />
        Команда
      </Title>

      {/* Сводка по группе */}
      <Card
        style={{
          background: '#1e1e3a',
          border: '1px solid #3a3a5a',
          marginBottom: 24,
        }}
        bodyStyle={{ padding: '20px 24px' }}
      >
        <Title level={5} style={{ color: '#a0a0b0', marginBottom: 16 }}>
          Сводка за сегодня
        </Title>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 'bold', color: '#3b82f6' }}>
              {totalMeetings}
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 13 }}>Встреч</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 'bold', color: '#10b981' }}>
              {totalRevenue.toLocaleString('ru-RU')} ₽
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 13 }}>Заработано</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 'bold', color: '#8b5cf6' }}>
              {activeMembers}
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 13 }}>Активных</div>
          </div>
        </div>
      </Card>

      {/* Список представителей */}
      <Title level={5} style={{ color: '#a0a0b0', marginBottom: 16 }}>
        Представители группы ({members.length})
      </Title>

      {members.length === 0 ? (
        <Empty description="Нет представителей в группе" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {members.map((member) => {
            const stats = memberStats.find((s) => s.id === member.id);
            const meetingsCount = Number(stats?.meetings_count) || 0;
            const revenue = Number(stats?.revenue) || 0;

            return (
              <Card
                key={member.id}
                onClick={() => loadMemberDetails(member.id)}
                style={{
                  background: '#1e1e3a',
                  border: '1px solid #3a3a5a',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                bodyStyle={{ padding: '16px 20px' }}
                hoverable
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <UserOutlined style={{ fontSize: 20, color: '#3b82f6' }} />
                    <div>
                      <div style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>
                        {member.full_name}
                      </div>
                      <div style={{ color: '#a0a0b0', fontSize: 12 }}>{member.email}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#3b82f6', fontWeight: 'bold', fontSize: 16 }}>
                      {meetingsCount} встр.
                    </div>
                    <div style={{ color: '#10b981', fontSize: 14 }}>
                      {revenue.toLocaleString('ru-RU')} ₽
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Детализация по выбранному представителю */}
      {selectedMember && memberDetails && (
        <Card
          style={{
            background: '#1e1e3a',
            border: '1px solid #3a3a5a',
            marginTop: 24,
          }}
          bodyStyle={{ padding: '20px 24px' }}
        >
          <Title level={5} style={{ color: '#fff', marginBottom: 16 }}>
            {memberDetails.member.full_name} — Детализация
          </Title>

          {/* План на сегодня */}
          {memberDetails.plan && (
            <div style={{ marginBottom: 20 }}>
              <Text style={{ color: '#a0a0b0', fontSize: 13 }}>План на сегодня:</Text>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                  marginTop: 8,
                }}
              >
                <div>
                  <div style={{ color: '#3b82f6', fontSize: 18, fontWeight: 'bold' }}>
                    {memberDetails.plan.assigned_phys}
                  </div>
                  <div style={{ color: '#a0a0b0', fontSize: 12 }}>Физ. лиц</div>
                </div>
                <div>
                  <div style={{ color: '#8b5cf6', fontSize: 18, fontWeight: 'bold' }}>
                    {memberDetails.plan.assigned_jur}
                  </div>
                  <div style={{ color: '#a0a0b0', fontSize: 12 }}>Юр. лиц</div>
                </div>
              </div>
              {memberDetails.plan.start_address && (
                <div style={{ marginTop: 12, color: '#a0a0b0', fontSize: 12 }}>
                  Адрес: {memberDetails.plan.start_address}
                </div>
              )}
            </div>
          )}

          {/* Встречи */}
          <Text style={{ color: '#a0a0b0', fontSize: 13 }}>
            Встречи сегодня ({memberDetails.meetings.length}):
          </Text>
          {memberDetails.meetings.length === 0 ? (
            <Empty description="Нет встреч" style={{ marginTop: 16 }} />
          ) : (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {memberDetails.meetings.map((m: any) => (
                <div
                  key={m.id}
                  style={{
                    background: '#0f0f23',
                    padding: '12px 16px',
                    borderRadius: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ color: '#fff', fontWeight: 'bold' }}>{m.activity_name}</div>
                    {m.address && (
                      <div style={{ color: '#a0a0b0', fontSize: 12 }}>{m.address}</div>
                    )}
                  </div>
                  <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: 16 }}>
                    {Number(m.total).toLocaleString('ru-RU')} ₽
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}