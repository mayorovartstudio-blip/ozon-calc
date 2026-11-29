import { Modal, List, Tag, Empty, Button, Typography, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { MeetingRecord, Activity } from '../types';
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
    >
      {activityRecords.length === 0 ? (
        <Empty description="Пока нет сохранённых встреч" />
      ) : (
        <List
          dataSource={activityRecords}
          renderItem={(rec) => (
            <List.Item
              actions={[
                <Button
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() => onDelete(rec.id)}
                >
                  Удалить
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Space>
                    <Text strong>{formatDate(rec.date)}</Text>
                    <Tag color={activity.color}>{rec.activityName}</Tag>
                  </Space>
                }
                description={
                  <div>
                    {rec.details.map((d, i) => (
                      <span key={i}>
                        {d.name}: {d.count} × {d.rate} ₽ = {d.amount.toLocaleString('ru-RU')} ₽
                        {i < rec.details.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </div>
                }
              />
              <Text strong style={{ fontSize: 16, color: activity.color }}>
                {rec.total.toLocaleString('ru-RU')} ₽
              </Text>
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
}