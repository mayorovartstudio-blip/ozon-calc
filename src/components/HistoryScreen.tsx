import { useState, useMemo } from 'react';
import { Card, Typography, Button, Tag, Divider } from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  CalendarOutlined,
  DownOutlined,
  UpOutlined,
  CreditCardOutlined,
  RiseOutlined,
  BankOutlined,
  FundOutlined,
} from '@ant-design/icons';
import { MeetingRecord, DailyPlan } from '../types';

const { Title, Text } = Typography;

const ICON_MAP: Record<string, React.ReactNode> = {
  CreditCardOutlined: <CreditCardOutlined />,
  RiseOutlined: <RiseOutlined />,
  BankOutlined: <BankOutlined />,
  FundOutlined: <FundOutlined />,
};

// 🔧 Вспомогательная функция: локальная дата в формате YYYY-MM-DD
function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 🔧 Извлекаем локальную дату из строки (ISO или любой формат)
function recordDateKey(dateStr: string): string {
  const d = new Date(dateStr);
  return toLocalDateKey(d);
}

interface HistoryScreenProps {
  records: MeetingRecord[];
  plan: DailyPlan | null;
  onTabChange: (tab: 'home' | 'report' | 'profile') => void;
  currentTab: 'home' | 'report' | 'profile';
}

export default function HistoryScreen({
  records,
  plan,
  onTabChange,
  currentTab,
}: HistoryScreenProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getWeekStart = (offset: number) => {
    const d = new Date(today);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff + offset * 7);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const weekStart = getWeekStart(weekOffset);

  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      days.push(d);
    }
    return days;
  }, [weekStart]);

  const weekDayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const monthNames = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];

  // 🔧 Исправлено: используем локальную дату вместо toISOString()
  const getRecordsForDate = (date: Date) => {
    const dateKey = toLocalDateKey(date);
    return records.filter((r) => recordDateKey(r.date) === dateKey);
  };

  const handlePrevWeek = () => {
    if (weekOffset > -4) setWeekOffset(weekOffset - 1);
    setExpandedDay(null);
  };

  const handleNextWeek = () => {
    if (weekOffset < 4) setWeekOffset(weekOffset + 1);
    setExpandedDay(null);
  };

  const toggleDay = (dateKey: string) => {
    setExpandedDay(expandedDay === dateKey ? null : dateKey);
  };

  const weekLabel = weekOffset === 0 ? 'Текущая неделя' : 
                    weekOffset === 1 ? 'Следующая неделя' :
                    weekOffset === -1 ? 'Предыдущая неделя' :
                    `Неделя ${weekOffset > 0 ? '+' : ''}${weekOffset}`;

  const weekRecords = weekDays.reduce((all, day) => {
    return [...all, ...getRecordsForDate(day)];
  }, [] as MeetingRecord[]);

  const weekTotal = weekRecords.reduce((sum, r) => sum + r.total, 0);

  return (
    <div style={{ padding: 12, maxWidth: 480, margin: '0 auto', paddingBottom: 70 }}>
      {/* Шапка */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ color: '#fff', margin: 0 }}>
          <CalendarOutlined style={{ marginRight: 8 }} />
          История
        </Title>
        <Text style={{ color: '#a0a0b0', fontSize: 12 }}>
          График работы и статистика
        </Text>
      </div>

      {/* Навигация по неделям */}
      <Card
        style={{
          background: '#1e1e3a',
          border: 'none',
          marginBottom: 12,
        }}
        bodyStyle={{ padding: '12px 16px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Button
            icon={<LeftOutlined />}
            onClick={handlePrevWeek}
            disabled={weekOffset <= -4}
            style={{
              background: 'transparent',
              border: '1px solid #3a3a5a',
              color: weekOffset <= -4 ? '#3a3a5a' : '#fff',
            }}
          />
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: 'bold' }}>
            {weekLabel}
          </Text>
          <Button
            icon={<RightOutlined />}
            onClick={handleNextWeek}
            disabled={weekOffset >= 4}
            style={{
              background: 'transparent',
              border: '1px solid #3a3a5a',
              color: weekOffset >= 4 ? '#3a3a5a' : '#fff',
            }}
          />
        </div>

        {/* Дни недели */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {weekDays.map((day, idx) => {
            const dayRecords = getRecordsForDate(day);
            const isToday = day.toDateString() === today.toDateString();
            // 🔧 Исправлено: локальная дата вместо toISOString()
            const dateKey = toLocalDateKey(day);
            const isExpanded = expandedDay === dateKey;
            const dayTotal = dayRecords.reduce((sum, r) => sum + r.total, 0);

            const dayName = weekDayNames[idx];
            const dayNum = day.getDate();
            const monthName = monthNames[day.getMonth()];

            return (
              <div key={idx}>
                {/* Строка дня */}
                <div
                  onClick={() => dayRecords.length > 0 && toggleDay(dateKey)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: isToday ? '#2563eb20' : dayRecords.length > 0 ? '#0f0f23' : '#1a1a2e',
                    border: isToday ? '1px solid #2563eb' : '1px solid #2a2d4a',
                    borderRadius: 8,
                    cursor: dayRecords.length > 0 ? 'pointer' : 'default',
                    opacity: dayRecords.length === 0 ? 0.5 : 1,
                  }}
                >
                  {/* Левая часть: день недели и дата */}
                  <div style={{ flex: 1 }}>
                    <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block' }}>
                      {dayName.toLowerCase()}
                    </Text>
                    <Text style={{ color: '#a0a0b0', fontSize: 11 }}>
                      {dayNum} {monthName}
                    </Text>
                  </div>

                  {/* Правая часть: количество встреч и сумма */}
                  {dayRecords.length > 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ textAlign: 'right' }}>
                        <Text style={{ color: '#2563eb', fontSize: 13, fontWeight: 'bold', display: 'block' }}>
                          {dayRecords.length} встр.
                        </Text>
                        <Text style={{ color: '#52c41a', fontSize: 11 }}>
                          {dayTotal.toLocaleString('ru-RU')} ₽
                        </Text>
                      </div>
                      {isExpanded ? (
                        <UpOutlined style={{ color: '#a0a0b0', fontSize: 12 }} />
                      ) : (
                        <DownOutlined style={{ color: '#a0a0b0', fontSize: 12 }} />
                      )}
                    </div>
                  ) : (
                    <Text style={{ color: '#3a3a5a', fontSize: 11 }}>
                      —
                    </Text>
                  )}
                </div>

                {/* Раскрытая информация о дне */}
                {isExpanded && dayRecords.length > 0 && (
                  <div
                    style={{
                      marginTop: 4,
                      padding: 12,
                      background: '#0f0f23',
                      border: '1px solid #2a2d4a',
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ color: '#a0a0b0', fontSize: 10, display: 'block', marginBottom: 8 }}>
                      ДЕТАЛИЗАЦИЯ ДНЯ
                    </Text>

                    {/* Группировка по активностям */}
                    {Object.entries(
                      dayRecords.reduce((acc, r) => {
                        if (!acc[r.activityKey]) acc[r.activityKey] = [];
                        acc[r.activityKey].push(r);
                        return acc;
                      }, {} as Record<string, MeetingRecord[]>)
                    ).map(([actKey, actRecords]) => {
                      const actTotal = actRecords.reduce((sum, r) => sum + r.total, 0);
                      const actName = actRecords[0].activityName;
                      const actIcon = actKey === 'card' ? 'CreditCardOutlined' :
                                      actKey === 'upgrade' ? 'RiseOutlined' :
                                      actKey === 'rko' ? 'BankOutlined' : 'FundOutlined';
                      const actColor = actKey === 'card' ? '#1890ff' :
                                       actKey === 'upgrade' ? '#52c41a' :
                                       actKey === 'rko' ? '#fa8c16' : '#722ed1';

                      return (
                        <div key={actKey} style={{ marginBottom: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ color: actColor, fontSize: 14 }}>{ICON_MAP[actIcon]}</span>
                              <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>
                                {actName}
                              </Text>
                              <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', background: '#2a2d4a', color: '#a0a0b0', border: 'none' }}>
                                {actRecords.length} встр.
                              </Tag>
                            </div>
                            <Text style={{ color: actColor, fontSize: 12, fontWeight: 'bold' }}>
                              {actTotal.toLocaleString('ru-RU')} ₽
                            </Text>
                          </div>

                          {/* Список встреч */}
                          <div style={{ paddingLeft: 20 }}>
                            {actRecords.map((r, rIdx) => (
                              <div
                                key={r.id}
                                style={{
                                  padding: '6px 0',
                                  borderBottom: rIdx < actRecords.length - 1 ? '1px solid #2a2d4a' : 'none',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Text style={{ color: '#a0a0b0', fontSize: 11 }}>
                                    {r.meetingId ? `ID: ${r.meetingId}` : `Встреча ${rIdx + 1}`}
                                  </Text>
                                  <Text style={{ color: '#52c41a', fontSize: 11, fontWeight: 'bold' }}>
                                    {r.total.toLocaleString('ru-RU')} ₽
                                  </Text>
                                </div>
                                {r.address && (
                                  <Text style={{ color: '#666', fontSize: 10, display: 'block', marginTop: 2 }}>
                                    📍 {r.address}
                                  </Text>
                                )}
                                {r.clientCategory && (
                                  <Tag style={{ margin: '2px 4px 0 0', fontSize: 9, padding: '0 3px', background: '#2a2d4a', color: '#a0a0b0', border: 'none' }}>
                                    {r.clientCategory === 'rf' ? 'РФ' : r.clientCategory === 'vnzh' ? 'С ВНЖ' : 'Без ВНЖ'}
                                  </Tag>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    <Divider style={{ margin: '10px 0', borderColor: '#2a2d4a' }} />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>
                        Итого за день:
                      </Text>
                      <Text style={{ color: '#52c41a', fontSize: 14, fontWeight: 'bold' }}>
                        {dayTotal.toLocaleString('ru-RU')} ₽
                      </Text>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Статистика за выбранную неделю */}
      <Card
        style={{
          background: '#1e1e3a',
          border: 'none',
          marginBottom: 12,
        }}
        bodyStyle={{ padding: '12px 16px' }}
      >
        <Text style={{ color: '#a0a0b0', fontSize: 11, display: 'block', marginBottom: 8 }}>
          СТАТИСТИКА ЗА НЕДЕЛЮ
        </Text>
        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
          <div>
            <div style={{ color: '#2563eb', fontSize: 24, fontWeight: 'bold' }}>
              {weekRecords.length}
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 10 }}>Встреч</div>
          </div>
          <div>
            <div style={{ color: '#52c41a', fontSize: 24, fontWeight: 'bold' }}>
              {weekTotal.toLocaleString('ru-RU')} ₽
            </div>
            <div style={{ color: '#a0a0b0', fontSize: 10 }}>Заработано</div>
          </div>
        </div>
      </Card>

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
          📅 История
        </Button>
      </div>
    </div>
  );
}