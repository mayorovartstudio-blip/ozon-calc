import { Card, Typography, Button, Tag, Empty } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { MeetingRecord, DailyPlan, CATEGORY_LABELS } from '../types';
import { exportToPDF, exportToTXT, exportToCSV, exportToJSON } from '../utils/export';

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

  const completedPhys = todayRecords.filter((r) => r.clientCategory !== null).length;
  const completedJur = todayRecords.filter((r) => r.clientCategory === null).length;
  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const failedPhys = Math.max(0, assignedPhys - completedPhys);
  const failedJur = Math.max(0, assignedJur - completedJur);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';
  const grandTotal = todayRecords.reduce((sum, r) => sum + r.total, 0);

  return (
    <div style={{ padding: 12, maxWidth: 480, margin: '0 auto', paddingBottom: 70 }}>
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 10 }} bodyStyle={{ padding: 12 }}>
        <Title level={4} style={{ margin: 0, color: '#fff', textAlign: 'center', fontSize: 16 }}>
          📊 Отчёт за сегодня
        </Title>
        <Text style={{ color: '#a0a0b0', display: 'block', textAlign: 'center', fontSize: 11 }}>
          {new Date().toLocaleDateString('ru-RU')}
        </Text>
      </Card>

      {/* Воронка дня */}
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 10 }} bodyStyle={{ padding: 12 }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block', marginBottom: 8 }}>
          Воронка дня
        </Text>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Назначено:</Text>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>
            {assignedPhys} физ / {assignedJur} юр
          </Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Успешно:</Text>
          <Text style={{ color: '#52c41a', fontSize: 12, fontWeight: 'bold' }}>
            {completedPhys} физ / {completedJur} юр
          </Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: '#a0a0b0', fontSize: 12 }}>Не успешно:</Text>
          <Text style={{ color: '#ef4444', fontSize: 12, fontWeight: 'bold' }}>
            {failedPhys} физ / {failedJur} юр
          </Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: '#a0a0b0', fontSize: 12 }}>CR:</Text>
          <div>
            <Tag color={Number(crPhys) >= 70 ? 'green' : 'red'} style={{ marginRight: 4 }}>физ {crPhys}%</Tag>
            <Tag color={Number(crJur) >= 70 ? 'green' : 'red'}>юр {crJur}%</Tag>
          </div>
        </div>
        <div style={{ borderTop: '1px solid #3a3a5a', paddingTop: 8, marginTop: 8, textAlign: 'center' }}>
          <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Заработано:</Text>
          <div>
            <Text style={{ color: '#52c41a', fontSize: 22, fontWeight: 'bold' }}>
              {grandTotal.toLocaleString('ru-RU')} ₽
            </Text>
          </div>
        </div>
      </Card>

      {/* Список встреч с новой структурой */}
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 10 }} bodyStyle={{ padding: 12 }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', display: 'block', marginBottom: 8 }}>
          Встречи ({todayRecords.length})
        </Text>

        {todayRecords.length === 0 ? (
          <Empty description="Нет встреч сегодня" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          todayRecords.map((rec) => {
            const catLabel = rec.clientCategory ? CATEGORY_LABELS[rec.clientCategory] : 'Юр';
            return (
              <div
                key={rec.id}
                style={{
                  background: '#0f0f23',
                  borderRadius: 8,
                  padding: 10,
                  marginBottom: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>
                    {rec.activityName}
                  </Text>
                  <Text style={{ color: '#52c41a', fontSize: 13, fontWeight: 'bold' }}>
                    {rec.total.toLocaleString('ru-RU')} ₽
                  </Text>
                </div>

                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <Tag style={{ fontSize: 10, padding: '0 6px', background: '#1a3a5a', color: '#5ba3ff', border: 'none' }}>
                    {catLabel}
                  </Tag>
                  {rec.meetingId && (
                    <Tag style={{ fontSize: 10, padding: '0 6px', background: '#3a3a5a', color: '#a0a0b0', border: 'none' }}>
                      ID: {rec.meetingId}
                    </Tag>
                  )}
                  <Text style={{ color: '#a0a0b0', fontSize: 10, alignSelf: 'center' }}>
                    {new Date(rec.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </div>

                {/* Детали с новой структурой (status вместо count) */}
                {rec.details.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      padding: '2px 0',
                    }}
                  >
                    <Text style={{ color: d.status === 'agreed' ? '#52c41a' : d.status === 'refused' ? '#ef4444' : '#8b5cf6' }}>
                      {d.status === 'agreed' ? '✓' : d.status === 'refused' ? '✗' : '—'} {d.name}
                    </Text>
                    <Text style={{ color: d.amount > 0 ? '#52c41a' : '#a0a0b0' }}>
                      {d.amount > 0 ? `${d.amount.toLocaleString('ru-RU')} ₽` : '0 ₽'}
                    </Text>
                  </div>
                ))}

                {/* Под-под-активности КК */}
                {rec.details.some((d) => d.subDetails && d.subDetails.length > 0) && (
                  <div style={{ marginTop: 4, paddingLeft: 8, borderLeft: '2px solid #1890ff' }}>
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
                                padding: '1px 0',
                              }}
                            >
                              <Text style={{ color: sd.status === 'agreed' ? '#52c41a' : sd.status === 'refused' ? '#ef4444' : '#8b5cf6' }}>
                                {sd.status === 'agreed' ? '✓' : sd.status === 'refused' ? '✗' : '—'} {sd.name}
                              </Text>
                              <Text style={{ color: sd.amount > 0 ? '#52c41a' : '#a0a0b0' }}>
                                {sd.amount > 0 ? `${sd.amount.toLocaleString('ru-RU')} ₽` : '0 ₽'}
                              </Text>
                            </div>
                          ))}
                        </div>
                      ))}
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
          onClick={() => onTabChange('home')}
          style={{ color: currentTab === 'home' ? '#2563eb' : '#a0a0b0', background: 'transparent', border: 'none' }}
        >
          🏠 Главная
        </Button>
        <Button
          onClick={() => onTabChange('report')}
          style={{ color: currentTab === 'report' ? '#2563eb' : '#a0a0b0', background: 'transparent', border: 'none' }}
        >
          📊 Отчёт
        </Button>
        <Button
          onClick={() => onTabChange('profile')}
          style={{ color: currentTab === 'profile' ? '#2563eb' : '#a0a0b0', background: 'transparent', border: 'none' }}
        >
          👤 Профиль
        </Button>
      </div>
    </div>
  );
}