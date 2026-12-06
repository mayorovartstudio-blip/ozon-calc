import { useState, useEffect } from 'react';
import { Card, Typography, Tag, Spin, message, Progress, Table, Modal } from 'antd';
import {
  ArrowLeftOutlined, UserOutlined, DollarOutlined,
  TrophyOutlined, FundOutlined, CalendarOutlined,
  UpOutlined, DownOutlined, FileTextOutlined, EyeOutlined,
  ScheduleOutlined,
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

const ACTIVITY_NAMES: Record<string, string> = {
  'premium': 'Премиум',
  'insurance': 'Страхование',
  'trv_debit': 'Дебетовая карта',
  'sign_cross_kk': 'Подписание КК',
  'b2c_login_day': 'B2C залогин',
  'cross_rko': 'РКО',
  'scoring_cross_kk': 'Скоринг КК',
  'trans_cross_kk': 'Транзакция КК',
  'trv_business': 'Бизнес-карта',
  'activate_bk': 'Мобильное приложение B2B',
  'b2b_login': 'B2B залогин',
};

interface CrDetail {
  cr_code: string; fact: number; plan: number; percent: number;
  threshold: number; coefficient: number; status: string;
}
interface MeetingDetail {
  name: string; status: string; rate: number; amount: number;
}
interface Meeting {
  id: number; activity_key: string; activity_name: string;
  client_category: string; total: number; date: string;
  details: MeetingDetail[];
}
interface RepData {
  rep: { id: number; full_name: string; email: string; base_salary: number; group_name: string };
  summary: { meetings_count: number; total_revenue: number; avg_check: number; total_planned: number };
  cr_details: CrDetail[];
  meetings: Meeting[];
  kpi_percent: number;
  total_coef: number;
  premium: number;
}

export default function RepresentativeReport({ repId, onBack }: { repId: number; onBack: () => void }) {
  const [data, setData] = useState<RepData | null>(null);
  const [loading, setLoading] = useState(true);
  const [meetingsExpanded, setMeetingsExpanded] = useState(false);
  const [kpiExpanded, setKpiExpanded] = useState(false); // НОВОЕ: свёрнут по умолчанию
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/leader/rep/${repId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.success) setData(json);
        else message.error(json.error || 'Ошибка загрузки');
      } catch (err) {
        console.error(err);
        message.error('Не удалось загрузить отчёт');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [repId]);

  const statusColor = (s: string) => s === 'green' ? '#52c41a' : s === 'yellow' ? '#faad14' : '#ef4444';
  const formatMoney = (n: number) => n.toLocaleString('ru-RU') + ' ₽';

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><Spin size="large" /></div>;
  if (!data) return <div style={{ padding: 40, color: '#fff' }}>Отчёт не найден</div>;

  const { rep, summary, cr_details, meetings, kpi_percent, total_coef, premium } = data;

  const meetingColumns = [
    { title: 'Дата', dataIndex: 'date', key: 'date', render: (d: string) => new Date(d).toLocaleDateString('ru-RU') },
    { title: 'Активность', dataIndex: 'activity_name', key: 'activity_name' },
    { title: 'Категория', dataIndex: 'client_category', key: 'client_category', render: (c: string) => c.toUpperCase() },
    { title: 'Сумма', dataIndex: 'total', key: 'total', render: (n: number) => formatMoney(n) },
    {
      title: 'Детали',
      key: 'details',
      render: (_: any, record: Meeting) => (
        <button
          onClick={() => setSelectedMeeting(record)}
          style={{
            background: 'transparent', border: '1px solid #3b82f6', color: '#3b82f6',
            padding: '2px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 11,
          }}
        >
          <EyeOutlined /> Подробнее
        </button>
      ),
    },
  ];

  const headerStyle: React.CSSProperties = {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    cursor: 'pointer', userSelect: 'none', padding: '4px 0',
  };

  // Подсчёт CR со статусом green/yellow/red для свёрнутого описания
  const kpiGreen = cr_details.filter(c => c.status === 'green').length;
  const kpiYellow = cr_details.filter(c => c.status === 'yellow').length;
  const kpiRed = cr_details.filter(c => c.status === 'red').length;

  return (
    <div style={{ padding: 16, maxWidth: 1200, margin: '0 auto' }}>
      <button onClick={onBack} style={{ marginBottom: 16, background: 'transparent', color: '#a0a0b0', border: 'none', cursor: 'pointer', fontSize: 14 }}>
        <ArrowLeftOutlined /> К списку команды
      </button>

      <Title level={3} style={{ color: '#fff' }}>
        <UserOutlined style={{ marginRight: 12 }} /> Отчёт: {rep.full_name}
      </Title>

      {/* Шапка представителя */}
      <Card style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #2d1b4e 100%)',
        border: '1px solid #3b82f6', marginBottom: 16,
      }} styles={{ body: { padding: '14px 18px' } }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <Text style={{ color: '#a0a0b0', fontSize: 12 }}>{rep.email} · {rep.group_name}</Text>
            <div style={{ fontSize: 32, fontWeight: 'bold', color: '#faad14', marginTop: 4 }}>
              Прогноз премии: {formatMoney(premium)}
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 11, marginTop: 4 }}>
              Оклад: {formatMoney(rep.base_salary)} (статичен) + Доход × Коэф: ({formatMoney(summary.total_revenue)} × {total_coef})
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 'bold', color: '#52c41a' }}>{kpi_percent}%</div>
            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Средний KPI</Text>
          </div>
        </div>
      </Card>

      {/* Сводка */}
      <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a', marginBottom: 16 }}
        styles={{ body: { padding: '14px 18px' } }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, textAlign: 'center' }}>
          <div>
            <ScheduleOutlined style={{ fontSize: 22, color: '#8b5cf6' }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#8b5cf6', marginTop: 6 }}>{summary.total_planned}</div>
            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Назначено встреч</Text>
          </div>
          <div>
            <CalendarOutlined style={{ fontSize: 22, color: '#3b82f6' }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#3b82f6', marginTop: 6 }}>{summary.meetings_count}</div>
            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Проведено встреч</Text>
          </div>
          <div>
            <FundOutlined style={{ fontSize: 22, color: '#06b6d4' }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#06b6d4', marginTop: 6 }}>{formatMoney(summary.total_revenue)}</div>
            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Доход со встреч</Text>
          </div>
          <div>
            <DollarOutlined style={{ fontSize: 22, color: '#faad14' }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#faad14', marginTop: 6 }}>{formatMoney(Number(summary.avg_check))}</div>
            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Средний чек</Text>
          </div>
        </div>
      </Card>

      {/* CR-показатели — АККОРДЕОН */}
      <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a', marginBottom: 16 }}
        styles={{ body: { padding: '14px 18px' } }}>
        <div onClick={() => setKpiExpanded(!kpiExpanded)} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <TrophyOutlined style={{ fontSize: 18, color: '#52c41a' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Выполнение KPI</Text>
            <Tag color="blue" style={{ marginLeft: 4 }}>{cr_details.length} CR</Tag>
            {!kpiExpanded && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                Успешные встречи с продажами / назначенные встречи ·
                <span style={{ color: '#52c41a' }}> {kpiGreen} выполнено</span>
                {kpiYellow > 0 && <span style={{ color: '#faad14' }}> · {kpiYellow} в зоне риска</span>}
                {kpiRed > 0 && <span style={{ color: '#ef4444' }}> · {kpiRed} не выполнено</span>}
              </Text>
            )}
          </div>
          {kpiExpanded ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
        </div>

        {kpiExpanded && (
          <div style={{ marginTop: 12 }}>
            {/* Общий план сверху */}
            <div style={{
              background: '#0f0f23', border: '1px solid #3b82f6', borderRadius: 6,
              padding: '10px 14px', marginBottom: 12,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <Text style={{ color: '#fff', fontSize: 13 }}>
                <ScheduleOutlined style={{ marginRight: 8, color: '#8b5cf6' }} />
                Назначено встреч на месяц:
              </Text>
              <Text strong style={{ color: '#8b5cf6', fontSize: 18 }}>{summary.total_planned}</Text>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 8 }}>
              {cr_details.map((cr) => (
                <div key={cr.cr_code} style={{
                  background: '#0f0f23',
                  border: `1px solid ${statusColor(cr.status)}`,
                  borderRadius: 6, padding: '8px 10px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>{cr.cr_code}</Text>
                    <Tag color={statusColor(cr.status)} style={{ margin: 0, fontSize: 10, padding: '0 6px' }}>
                      x{cr.coefficient}
                    </Tag>
                  </div>
                  <div style={{ color: '#a0a0b0', fontSize: 11, marginTop: 4 }}>
                    {CR_DESCRIPTIONS[cr.cr_code]}
                  </div>
                  <div style={{ color: '#fff', fontSize: 12, fontWeight: 'bold', marginTop: 4 }}>
                    Успешных: {cr.fact} / {cr.plan} ({cr.percent}%)
                  </div>
                  <div style={{ color: '#707080', fontSize: 10 }}>порог: {cr.threshold}%</div>
                  <Progress
                    percent={cr.percent}
                    showInfo={false}
                    strokeColor={statusColor(cr.status)}
                    railColor="#3a3a5a"
                    size="small"
                    style={{ marginTop: 6 }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Встречи — АККОРДЕОН */}
      <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}
        styles={{ body: { padding: '14px 18px' } }}>
        <div onClick={() => setMeetingsExpanded(!meetingsExpanded)} style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileTextOutlined style={{ fontSize: 18, color: '#8b5cf6' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>Встречи за месяц</Text>
            <Tag color="blue" style={{ marginLeft: 4 }}>{meetings.length}</Tag>
            {!meetingsExpanded && (
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 8 }}>
                Таблица всех встреч представителя за текущий месяц с датами и суммами
              </Text>
            )}
          </div>
          {meetingsExpanded ? <UpOutlined style={{ color: '#a0a0b0' }} /> : <DownOutlined style={{ color: '#a0a0b0' }} />}
        </div>

        {meetingsExpanded && (
          <div style={{ marginTop: 12 }}>
            <Table
              columns={meetingColumns}
              dataSource={meetings}
              rowKey="id"
              pagination={{ pageSize: 10, showSizeChanger: false }}
              size="small"
              style={{ color: '#fff' }}
            />
          </div>
        )}
      </Card>

      {/* МОДАЛЬНОЕ ОКНО С ДЕТАЛЯМИ ВСТРЕЧИ */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileTextOutlined style={{ color: '#8b5cf6' }} />
            <Text strong style={{ color: '#fff', fontSize: 15 }}>
              Детали встречи {selectedMeeting && new Date(selectedMeeting.date).toLocaleDateString('ru-RU')}
            </Text>
          </div>
        }
        open={selectedMeeting !== null}
        onCancel={() => setSelectedMeeting(null)}
        footer={null}
        closable={true}
        width={520}
        style={{ top: 40 }}
        wrapClassName="dark-meeting-modal"
      >
        {selectedMeeting && (
          <div>
            <div style={{ marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid #3a3a5a' }}>
              <Text style={{ color: '#a0a0b0', fontSize: 12 }}>
                Активность: <Text style={{ color: '#fff' }}>{selectedMeeting.activity_name}</Text>
              </Text>
              <Text style={{ color: '#a0a0b0', fontSize: 12, marginLeft: 16 }}>
                Категория: <Text style={{ color: '#fff' }}>{selectedMeeting.client_category.toUpperCase()}</Text>
              </Text>
            </div>

            {selectedMeeting.details.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Text style={{ color: '#a0a0b0' }}>Детали не найдены</Text>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedMeeting.details.map((d, idx) => (
                  <div key={idx} style={{
                    background: '#1e1e3a', border: '1px solid #3a3a5a',
                    borderRadius: 6, padding: '10px 12px',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}>
                    <div>
                      <Text strong style={{ color: '#fff', fontSize: 13 }}>
                        {ACTIVITY_NAMES[d.name] || d.name}
                      </Text>
                      <div style={{ color: '#a0a0b0', fontSize: 11, marginTop: 2 }}>
                        Статус:{' '}
                        <Text style={{ color: d.status === 'agreed' ? '#52c41a' : '#ef4444' }}>
                          {d.status === 'agreed' ? 'Согласовано' : 'Отказ'}
                        </Text>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: '#faad14', fontSize: 14, fontWeight: 'bold' }}>
                        {formatMoney(d.amount)}
                      </div>
                      <div style={{ color: '#a0a0b0', fontSize: 10 }}>
                        ставка: {formatMoney(d.rate)}
                      </div>
                    </div>
                  </div>
                ))}

                <div style={{
                  marginTop: 12, paddingTop: 12, borderTop: '1px solid #3a3a5a',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <Text strong style={{ color: '#fff', fontSize: 13 }}>Итого:</Text>
                  <Text strong style={{ color: '#faad14', fontSize: 18 }}>
                    {formatMoney(selectedMeeting.details.reduce((s, d) => s + d.amount, 0))}
                  </Text>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}