import { useState, useEffect } from 'react';
import { Card, Typography, Tag, Spin, message, Progress } from 'antd';
import {
  ArrowLeftOutlined, TeamOutlined, DollarOutlined, CalendarOutlined,
  TrophyOutlined, BarChartOutlined, FundOutlined, CrownOutlined,
  DashboardOutlined, DownOutlined, UpOutlined, UserOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const API_URL = 'http://localhost:3001';

const CR_DESCRIPTIONS: Record<string, string> = {
  'CR1-3': 'Идентификации B2C',
  'CR4-5': 'Идентификации B2B',
  'CR6': 'Мобильное приложение B2B',
  'CR9': 'Кросс-продажа Премиум',
  'CR10': 'Карты с активацией',
  'CR13': 'РКО по заявке B2C',
  'CR14': 'Страховые продукты',
  'CR16': 'Скоринг КК в день ИД',
  'CR17': 'Подписание договора КК',
  'CR18': 'Внешние транзакции (дебет)',
  'CR19': 'Транзакции бизнес-карта',
  'CR20': 'Транзакции кросс-карты',
  'CR21': 'Транзакции КК',
};

interface CrDetail {
  cr_code: string; fact: number; plan: number; percent: number;
  threshold: number; coefficient: number; status: string;
}
interface TeamMember {
  id: number; full_name: string; base_salary: number;
  meeting_revenue: number; meetings_count: number;
  kpi_percent: number; total_coef: number; premium: number;
  cr_details: CrDetail[];
}
interface Summary {
  total_members: number; avg_kpi_percent: number;
  total_premium: number; total_revenue: number; days_left: number;
}
interface MyPremium {
  base_salary: number; total_coef: number; group_revenue: number;
  revenue_bonus: number; premium: number; team_size: number;
  details: (CrDetail & { cr_name: string })[];
}

export default function LeaderScreen({ onBack }: { onBack: () => void }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [myPremium, setMyPremium] = useState<MyPremium | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [expandedBlocks, setExpandedBlocks] = useState({
    myPremium: false,
    summary: false,
    chart: false,
    team: false,
  });

  const toggleBlock = (block: keyof typeof expandedBlocks) => {
    setExpandedBlocks(prev => ({ ...prev, [block]: !prev[block] }));
  };

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };
        const [dashRes, myRes] = await Promise.all([
          fetch(`${API_URL}/leader/dashboard`, { headers }),
          fetch(`${API_URL}/leader/my-premium`, { headers }),
        ]);
        const dash = await dashRes.json();
        const my = await myRes.json();
        if (dash.success) { setSummary(dash.summary); setTeam(dash.team); }
        if (my.success) setMyPremium(my);
      } catch (err) {
        console.error(err);
        message.error('Не удалось загрузить дашборд');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusColor = (s: string) =>
    s === 'green' ? '#52c41a' : s === 'yellow' ? '#faad14' : '#ef4444';
  const formatMoney = (n: number) => n.toLocaleString('ru-RU') + ' ₽';

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><Spin size="large" /></div>;

  const sortedTeam = [...team].sort((a, b) => b.premium - a.premium);
  const maxPremium = Math.max(...sortedTeam.map(m => m.premium), 1);
  const chartData = sortedTeam.slice(0, 15);

  const headerStyle: React.CSSProperties = {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    cursor: 'pointer', userSelect: 'none', padding: '4px 0',
  };

  return (
    <div style={{ padding: 16, maxWidth: 1400, margin: '0 auto' }}>
      <button onClick={onBack} style={{ marginBottom: 16, background: 'transparent', color: '#a0a0b0', border: 'none', cursor: 'pointer', fontSize: 14 }}>
        <ArrowLeftOutlined /> На главную
      </button>

      <Title level={3} style={{ color: '#fff', marginBottom: 16 }}>
        <DashboardOutlined style={{ marginRight: 12 }} /> Панель руководителя
      </Title>

      {/* БЛОК 1: МОЯ ПРЕМИЯ */}
      <Card
        style={{
          background: expandedBlocks.myPremium
            ? 'linear-gradient(135deg, #1e3a5f 0%, #2d1b4e 100%)'
            : '#1e1e3a',
          border: '1px solid #3b82f6',
          marginBottom: 12,
        }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <div onClick={() => toggleBlock('myPremium')} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CrownOutlined style={{ fontSize: 18, color: '#faad14' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Моя премия (руководитель)</Text>
            {!expandedBlocks.myPremium && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                Оклад + (5% от дохода группы × групповые KPI-коэффициенты)
              </Text>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {expandedBlocks.myPremium && (
              <Text style={{ color: '#faad14', fontSize: 13 }}>
                {formatMoney(myPremium?.premium || 0)}
              </Text>
            )}
            {expandedBlocks.myPremium ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
          </div>
        </div>

        {expandedBlocks.myPremium && myPremium && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 36, fontWeight: 'bold', color: '#faad14' }}>
                  {formatMoney(myPremium.premium)}
                </div>
                <div style={{ color: '#a0a0b0', fontSize: 11, marginTop: 4 }}>
                  Оклад: {formatMoney(myPremium.base_salary)} (статичен) ·
                  Бонус 5% от группы: {formatMoney(myPremium.revenue_bonus)} × коэф {myPremium.total_coef}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <Text style={{ color: '#a0a0b0', fontSize: 11 }}>В группе</Text>
                <div style={{ fontSize: 22, fontWeight: 'bold', color: '#3b82f6' }}>
                  {myPremium.team_size} <UserOutlined />
                </div>
                <Text style={{ color: '#a0a0b0', fontSize: 11 }}>
                  Доход группы: {formatMoney(myPremium.group_revenue)}
                </Text>
              </div>
            </div>

            {myPremium.details.length > 0 && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #3a3a5a' }}>
                <Text style={{ color: '#fff', fontSize: 12, display: 'block', marginBottom: 8 }}>
                  Влияние групповых KPI на премию:
                </Text>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 6 }}>
                  {myPremium.details.map((cr) => (
                    <div key={cr.cr_code} style={{
                      background: '#0f0f23',
                      border: `1px solid ${statusColor(cr.status)}`,
                      borderRadius: 5, padding: '6px 8px',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>{cr.cr_code}</Text>
                        <Tag color={statusColor(cr.status)} style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '14px' }}>
                          x{cr.coefficient}
                        </Tag>
                      </div>
                      <div style={{ color: '#a0a0b0', fontSize: 10 }}>
                        {cr.fact}/{cr.plan} ({cr.percent}%) · порог {cr.threshold}%
                      </div>
                      <div style={{ color: '#707080', fontSize: 9 }}>{cr.cr_name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* БЛОК 2: СВОДКА ГРУППЫ */}
      <Card
        style={{ background: '#1e1e3a', border: '1px solid #3a3a5a', marginBottom: 12 }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <div onClick={() => toggleBlock('summary')} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <DashboardOutlined style={{ fontSize: 18, color: '#3b82f6' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Сводка группы</Text>
            {!expandedBlocks.summary && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                {summary?.total_members} представителей · средний KPI {summary?.avg_kpi_percent}% · прогноз {formatMoney(summary?.total_premium || 0)}
              </Text>
            )}
          </div>
          {expandedBlocks.summary ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
        </div>

        {expandedBlocks.summary && summary && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16, textAlign: 'center', marginTop: 12 }}>
            <div>
              <TeamOutlined style={{ fontSize: 22, color: '#3b82f6' }} />
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#fff', marginTop: 6 }}>{summary.total_members}</div>
              <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Представителей</Text>
            </div>
            <div>
              <TrophyOutlined style={{ fontSize: 22, color: '#52c41a' }} />
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a', marginTop: 6 }}>{summary.avg_kpi_percent}%</div>
              <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Средний KPI</Text>
            </div>
            <div>
              <FundOutlined style={{ fontSize: 22, color: '#06b6d4' }} />
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#06b6d4', marginTop: 6 }}>{formatMoney(summary.total_revenue)}</div>
              <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Доход со встреч</Text>
            </div>
            <div>
              <DollarOutlined style={{ fontSize: 22, color: '#faad14' }} />
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#faad14', marginTop: 6 }}>{formatMoney(summary.total_premium)}</div>
              <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Премии команды</Text>
            </div>
            <div>
              <CalendarOutlined style={{ fontSize: 22, color: '#8b5cf6' }} />
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#8b5cf6', marginTop: 6 }}>{summary.days_left}</div>
              <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Дней до конца мес.</Text>
            </div>
          </div>
        )}
      </Card>

      {/* БЛОК 3: ГРАФИК + РАСШИФРОВКА CR */}
      <Card
        style={{ background: '#1e1e3a', border: '1px solid #3a3a5a', marginBottom: 12 }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <div onClick={() => toggleBlock('chart')} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BarChartOutlined style={{ fontSize: 18, color: '#8b5cf6' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Топ-15 по прогнозу премии + расшифровка CR</Text>
            {!expandedBlocks.chart && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                Лидеры группы и значение каждого CR-показателя из приказа
              </Text>
            )}
          </div>
          {expandedBlocks.chart ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
        </div>

        {expandedBlocks.chart && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginTop: 12, alignItems: 'start' }}>
            <div>
              <Text style={{ color: '#a0a0b0', fontSize: 12, display: 'block', marginBottom: 8 }}>Топ-15 по прогнозу премии</Text>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {chartData.map((m, idx) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 22, color: '#a0a0b0', fontSize: 11, textAlign: 'right' }}>{idx + 1}</div>
                    <div style={{ width: 110, color: '#fff', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.full_name}
                    </div>
                    <div style={{ flex: 1, background: '#3a3a5a', borderRadius: 4, height: 18, position: 'relative', overflow: 'hidden' }}>
                      <div style={{
                        width: `${(m.premium / maxPremium) * 100}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                        borderRadius: 4,
                      }} />
                      <div style={{ position: 'absolute', right: 6, top: 0, lineHeight: '18px', color: '#fff', fontSize: 10, fontWeight: 'bold' }}>
                        {formatMoney(m.premium)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Text style={{ color: '#a0a0b0', fontSize: 12, display: 'block', marginBottom: 8 }}>Расшифровка CR</Text>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {Object.entries(CR_DESCRIPTIONS).map(([code, desc]) => (
                  <div key={code} style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                    <Tag color="blue" style={{ margin: 0, fontSize: 10, minWidth: 42, textAlign: 'center' }}>{code}</Tag>
                    <Text style={{ color: '#a0a0b0', fontSize: 11 }}>{desc}</Text>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* БЛОК 4: РЕЙТИНГ КОМАНДЫ */}
      <Card
        style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <div onClick={() => toggleBlock('team')} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <TeamOutlined style={{ fontSize: 18, color: '#3b82f6' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Рейтинг команды</Text>
            <Tag color="blue" style={{ marginLeft: 4 }}>{sortedTeam.length}</Tag>
            {!expandedBlocks.team && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                Оклад + (доход со встреч × KPI-коэффициент) — оклад защищён, коэф влияет только на переменную часть
              </Text>
            )}
          </div>
          {expandedBlocks.team ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
        </div>

        {expandedBlocks.team && (
          <div style={{ marginTop: 12 }}>
            <div style={{ maxHeight: 'calc(100vh - 380px)', overflowY: 'auto', paddingRight: 8 }}>
              {sortedTeam.map((member, idx) => (
                <Card
                  key={member.id}
                  size="small"
                  style={{
                    background: '#0f0f23',
                    border: expandedId === member.id ? '1px solid #3b82f6' : '1px solid #3a3a5a',
                    marginBottom: 6, cursor: 'pointer',
                  }}
                  styles={{ body: { padding: '10px 14px' } }}
                  onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 26, height: 26, borderRadius: '50%',
                        background: idx < 3 ? '#faad14' : '#3b82f6', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 'bold', flexShrink: 0,
                      }}>{idx + 1}</div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.hash = `#report/${member.id}`;
                        }}
                        style={{
                          width: 22, height: 22, borderRadius: '50%',
                          background: 'transparent',
                          border: '1.5px solid #60a5fa',
                          color: '#60a5fa',
                          fontSize: 11, fontWeight: 'bold',
                          cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0, padding: 0, lineHeight: 1,
                        }}
                        title="Отчёт по представителю"
                      >
                        i
                      </button>

                      <div>
                        <Text strong style={{ color: '#fff', fontSize: 14 }}>{member.full_name}</Text>
                        <div style={{ color: '#a0a0b0', fontSize: 11 }}>
                          Оклад: {formatMoney(member.base_salary)} · Встреч: {member.meetings_count} ·
                          Доход: {formatMoney(member.meeting_revenue)} · Коэф: {member.total_coef}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 17, fontWeight: 'bold', color: '#faad14' }}>{formatMoney(member.premium)}</div>
                      <Text style={{ color: '#a0a0b0', fontSize: 10 }}>оклад + (встречи × коэф)</Text>
                    </div>
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <Text style={{ color: '#a0a0b0', fontSize: 11 }}>KPI</Text>
                      <Text style={{ color: '#fff', fontSize: 11 }}>{member.kpi_percent}%</Text>
                    </div>
                    <Progress
                      percent={member.kpi_percent} showInfo={false}
                      strokeColor={member.kpi_percent >= 70 ? '#52c41a' : member.kpi_percent >= 40 ? '#faad14' : '#ef4444'}
                      railColor="#3a3a5a" size="small"
                    />
                  </div>

                  {expandedId === member.id && (
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #3a3a5a' }}>
                      <Text strong style={{ color: '#fff', fontSize: 12, display: 'block', marginBottom: 8 }}>CR-показатели</Text>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 6 }}>
                        {member.cr_details.map((cr) => (
                          <div key={cr.cr_code} style={{
                            background: '#1e1e3a',
                            border: `1px solid ${statusColor(cr.status)}`,
                            borderRadius: 5, padding: '6px 8px',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>{cr.cr_code}</Text>
                              <Tag color={statusColor(cr.status)} style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '14px' }}>x{cr.coefficient}</Tag>
                            </div>
                            <div style={{ color: '#a0a0b0', fontSize: 10 }}>{cr.fact}/{cr.plan} ({cr.percent}%)</div>
                            <div style={{ color: '#707080', fontSize: 9 }}>{CR_DESCRIPTIONS[cr.cr_code]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}