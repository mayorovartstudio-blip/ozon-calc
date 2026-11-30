import { useState } from 'react';
import { Card, Typography, Button, Tag, Empty } from 'antd';
import {
  DownloadOutlined,
  DownOutlined,
  UpOutlined,
  UserOutlined,
  BankFilled,
} from '@ant-design/icons';
import { MeetingRecord, DailyPlan, CATEGORY_LABELS } from '../types';
import { ACTIVITIES } from '../data/activities';
import { exportToPDF, exportToTXT, exportToCSV, exportToJSON } from '../utils/export';

const { Title, Text } = Typography;

interface ReportScreenProps {
  records: MeetingRecord[];
  plan: DailyPlan | null;
  onTabChange: (tab: 'home' | 'report' | 'profile') => void;
  currentTab: 'home' | 'report' | 'profile';
}

export default function ReportScreen({ records, plan, onTabChange, currentTab }: ReportScreenProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedIds(newSet);
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.date.slice(0, 10) === todayKey);

  const completedPhys = todayRecords.filter((r) => r.clientCategory !== null).length;
  const completedJur = todayRecords.filter((r) => r.clientCategory === null).length;
  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const failedPhys = Math.max(0, assignedPhys - completedPhys);
  const failedJur = Math.max(0, assignedJur - completedJur);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';
  const grandTotal = todayRecords.reduce((sum, r) => sum + r.total, 0);

  const getActivityColor = (activityKey: string): string => {
    const act = ACTIVITIES.find((a) => a.key === activityKey);
    return act?.color ?? '#2563eb';
  };

  return (
    <div style={{ padding: 12, maxWidth: 480, margin: '0 auto', paddingBottom: 70 }}>

      {/* Компактная сводка — одна карточка */}
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 10 }} bodyStyle={{ padding: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block' }}>
              📊 {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
            </Text>
            <Text style={{ color: '#a0a0b0', fontSize: 10 }}>
              {todayRecords.length} встр.
            </Text>
          </div>
          <Text style={{ color: '#52c41a', fontSize: 20, fontWeight: 'bold' }}>
            {grandTotal.toLocaleString('ru-RU')} ₽
          </Text>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          <div style={{ background: '#0f0f23', borderRadius: 6, padding: '6px 8px', textAlign: 'center' }}>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>Назначено</Text>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>
              {assignedPhys + assignedJur}
            </Text>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>
              {assignedPhys}ф / {assignedJur}ю
            </Text>
          </div>
          <div style={{ background: '#0f0f23', borderRadius: 6, padding: '6px 8px', textAlign: 'center' }}>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>Успешно</Text>
            <Text style={{ color: '#52c41a', fontSize: 13, fontWeight: 'bold' }}>
              {completedPhys + completedJur}
            </Text>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>
              {completedPhys}ф / {completedJur}ю
            </Text>
          </div>
          <div style={{ background: '#0f0f23', borderRadius: 6, padding: '6px 8px', textAlign: 'center' }}>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>CR</Text>
            <Text style={{ color: Number(crPhys) >= 70 ? '#52c41a' : '#ef4444', fontSize: 13, fontWeight: 'bold' }}>
              {crPhys}%
            </Text>
            <Text style={{ color: '#a0a0b0', fontSize: 9, display: 'block' }}>
              физ / юр {crJur}%
            </Text>
          </div>
        </div>
      </Card>

      {/* Список встреч — свёрнутый по умолчанию */}
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 10 }} bodyStyle={{ padding: 12 }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block', marginBottom: 8 }}>
          Встречи ({todayRecords.length})
        </Text>

        {todayRecords.length === 0 ? (
          <Empty description="Нет встреч сегодня" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          todayRecords.map((rec) => {
            const catLabel = rec.clientCategory ? CATEGORY_LABELS[rec.clientCategory] : 'Юр';
            const activityColor = getActivityColor(rec.activityKey);
            const isExpanded = expandedIds.has(rec.id);
            const agreedCount = rec.details.filter((d) => d.status === 'agreed').length;
            const refusedCount = rec.details.filter((d) => d.status === 'refused').length;
            const time = new Date(rec.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

            return (
              <div
                key={rec.id}
                onClick={() => toggleExpand(rec.id)}
                style={{
                  background: '#0f0f23',
                  border: 'none',
                  borderLeft: `3px solid ${activityColor}`,
                  borderRadius: 8,
                  marginBottom: 6,
                  padding: '10px 12px',
                  cursor: 'pointer',
                }}
              >
                {/* Шапка встречи — всегда видна */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                    <div style={{ color: activityColor, fontSize: 16, marginRight: 8 }}>
                      {rec.clientCategory ? <UserOutlined /> : <BankFilled />}
                    </div>
                    <div>
                      <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block' }}>
                        {rec.activityName}
                      </Text>
                      <div style={{ display: 'flex', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                        <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '16px', background: '#1a3a5a', color: '#5ba3ff', border: 'none' }}>
                          {catLabel}
                        </Tag>
                        {rec.meetingId && (
                          <Tag style={{ margin: 0, fontSize: 9, padding: '0 4px', lineHeight: '16px', background: '#3a3a5a', color: '#a0a0b0', border: 'none' }}>
                            ID: {rec.meetingId}
                          </Tag>
                        )}
                        <Text style={{ color: '#a0a0b0', fontSize: 10, alignSelf: 'center' }}>
                          {time}
                        </Text>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ textAlign: 'right' }}>
                      <Text style={{ color: '#52c41a', fontSize: 14, fontWeight: 'bold', display: 'block' }}>
                        {rec.total.toLocaleString('ru-RU')} ₽
                      </Text>
                      <Text style={{ color: '#a0a0b0', fontSize: 9 }}>
                        ✓{agreedCount} ✗{refusedCount}
                      </Text>
                    </div>
                    <div style={{ color: '#a0a0b0', fontSize: 12 }}>
                      {isExpanded ? <UpOutlined /> : <DownOutlined />}
                    </div>
                  </div>
                </div>

                {/* Детали — видны только при раскрытии */}
                {isExpanded && (
                  <div
                    style={{
                      marginTop: 10,
                      paddingTop: 10,
                      borderTop: '1px solid #3a3a5a',
                    }}
                  >
                    {rec.details.map((d, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 11,
                          padding: '3px 0',
                        }}
                      >
                        <Text
                          style={{
                            color:
                              d.status === 'agreed'
                                ? '#52c41a'
                                : d.status === 'refused'
                                ? '#ef4444'
                                : '#8b5cf6',
                            fontSize: 11,
                          }}
                        >
                          {d.status === 'agreed' ? '✓' : d.status === 'refused' ? '✗' : '—'} {d.name}
                        </Text>
                        <Text style={{ color: d.amount > 0 ? '#52c41a' : '#a0a0b0', fontSize: 11 }}>
                          {d.amount > 0 ? `${d.amount.toLocaleString('ru-RU')} ₽` : '0 ₽'}
                        </Text>
                      </div>
                    ))}

                    {/* Под-под-активности КК */}
                    {rec.details.some((d) => d.subDetails && d.subDetails.length > 0) && (
                      <div style={{ marginTop: 6, paddingLeft: 8, borderLeft: `2px solid ${activityColor}` }}>
                        {rec.details
                          .filter((d) => d.subDetails && d.subDetails.length > 0)
                          .map((d, i) => (
                            <div key={i}>
                              {d.subDetails!.map((sd, j) => (
                                <div
                                  key={j}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontSize: 10,
                                    padding: '2px 0',
                                  }}
                                >
                                  <Text
                                    style={{
                                      color:
                                        sd.status === 'agreed'
                                          ? '#52c41a'
                                          : sd.status === 'refused'
                                          ? '#ef4444'
                                          : '#8b5cf6',
                                      fontSize: 10,
                                    }}
                                  >
                                    {sd.status === 'agreed' ? '✓' : sd.status === 'refused' ? '✗' : '—'} {sd.name}
                                  </Text>
                                  <Text style={{ color: sd.amount > 0 ? '#52c41a' : '#a0a0b0', fontSize: 10 }}>
                                    {sd.amount > 0 ? `${sd.amount.toLocaleString('ru-RU')} ₽` : '0 ₽'}
                                  </Text>
                                </div>
                              ))}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </Card>

      {/* Экспорт */}
      <Card style={{ background: '#1e1e3a', border: 'none' }} bodyStyle={{ padding: 12 }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block', marginBottom: 8 }}>
          Экспорт отчёта
        </Text>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Button
            block
            icon={<DownloadOutlined />}
            onClick={() => exportToPDF(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#2563eb', color: '#fff', border: 'none', height: 40 }}
          >
            PDF
          </Button>
          <Button
            block
            icon={<DownloadOutlined />}
            onClick={() => exportToTXT(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 40 }}
          >
            TXT
          </Button>
          <Button
            block
            icon={<DownloadOutlined />}
            onClick={() => exportToCSV(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 40 }}
          >
            CSV
          </Button>
          <Button
            block
            icon={<DownloadOutlined />}
            onClick={() => exportToJSON(records, plan)}
            disabled={todayRecords.length === 0}
            style={{ background: '#1e1e3a', color: '#fff', border: '1px solid #3a3a5a', height: 40 }}
          >
            JSON
          </Button>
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
          👤 Профиль
        </Button>
      </div>
    </div>
  );
}