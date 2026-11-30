import { Modal, List, Tag, Empty, Button, Typography, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { MeetingRecord, Activity, CATEGORY_LABELS } from '../types';
import { formatDate } from '../utils/export';

const { Text } = Typography;

interface HistoryModalProps {
  open: boolean;
  activity: Activity;
  records: MeetingRecord[];
  onClose: () => void;
  onDelete: (id: string) => void;
}

export default function HistoryModal({ open, activity, records, onClose, onDelete }: HistoryModalProps) {
  const activityRecords = records
    .filter((r) => r.activityKey === activity.key)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <Modal
      title={`История встреч: ${activity.name}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={700}
      bodyStyle={{ background: '#1e1e3a', color: '#fff' }}
    >
      {activityRecords.length === 0 ? (
        <Empty description="Пока нет сохранённых встреч" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <List
          dataSource={activityRecords}
          renderItem={(rec) => {
            const catLabel = rec.clientCategory ? CATEGORY_LABELS[rec.clientCategory] : 'Юр';
            return (
              <List.Item
                key={rec.id}
                actions={[
                  <Button
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => onDelete(rec.id)}
                    style={{ background: '#0f0f23', borderColor: '#ef4444', color: '#ef4444' }}
                  >
                    Удалить
                  </Button>,
                ]}
                style={{
                  background: '#0f0f23',
                  border: '1px solid #3a3a5a',
                  borderRadius: 8,
                  marginBottom: 8,
                  padding: '10px 12px',
                }}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <Text strong style={{ color: '#fff' }}>{formatDate(rec.date)}</Text>
                      <Tag style={{ background: activity.color, color: '#fff', border: 'none', fontSize: 10 }}>
                        {rec.activityName}
                      </Tag>
                      <Tag style={{ background: '#1a3a5a', color: '#5ba3ff', border: 'none', fontSize: 10 }}>
                        {catLabel}
                      </Tag>
                      {rec.meetingId && (
                        <Tag style={{ background: '#3a3a5a', color: '#a0a0b0', border: 'none', fontSize: 10 }}>
                          ID: {rec.meetingId}
                        </Tag>
                      )}
                    </Space>
                  }
                  description={
                    <div style={{ marginTop: 6 }}>
                      {rec.details.map((d, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, padding: '2px 0' }}>
                          <Text style={{
                            color: d.status === 'agreed' ? '#52c41a' : d.status === 'refused' ? '#ef4444' : '#8b5cf6',
                            fontSize: 11,
                          }}>
                            {d.status === 'agreed' ? '✓' : d.status === 'refused' ? '✗' : '—'} {d.name}
                          </Text>
                          <Text style={{ color: d.amount > 0 ? '#52c41a' : '#a0a0b0', fontSize: 11 }}>
                            {d.amount > 0 ? `${d.amount.toLocaleString('ru-RU')} ₽` : '0 ₽'}
                          </Text>
                        </div>
                      ))}

                      {/* Под-под-активности КК */}
                      {rec.details.some((d) => d.subDetails && d.subDetails.length > 0) && (
                        <div style={{ marginTop: 4, paddingLeft: 8, borderLeft: `2px solid ${activity.color}` }}>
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
                                    <Text style={{
                                      color: sd.status === 'agreed' ? '#52c41a' : sd.status === 'refused' ? '#ef4444' : '#8b5cf6',
                                      fontSize: 10,
                                    }}>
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
                  }
                />
                <Text strong style={{ fontSize: 16, color: activity.color, whiteSpace: 'nowrap' }}>
                  {rec.total.toLocaleString('ru-RU')} ₽
                </Text>
              </List.Item>
            );
          }}
        />
      )}
    </Modal>
  );
}