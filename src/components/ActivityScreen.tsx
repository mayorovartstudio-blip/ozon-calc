import { useState, useMemo } from 'react';
import { Card, Typography, Button, Input, Tag, message, Segmented } from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  CheckOutlined,
  CloseOutlined,
  MinusOutlined,
  CreditCardOutlined,
  DownOutlined,
  UpOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Activity, MeetingRecord, ClientCategory, SubStatus, SubActivity } from '../types';

const { Title, Text } = Typography;

interface ActivityScreenProps {
  activity: Activity;
  onSaveRecord: (record: MeetingRecord) => void;
  onBack: () => void;
}

export default function ActivityScreen({ activity, onSaveRecord, onBack }: ActivityScreenProps) {
  const [meetingId, setMeetingId] = useState('');
  const [address, setAddress] = useState('');
  const [clientCategory, setClientCategory] = useState<ClientCategory>('rf');
  const [statuses, setStatuses] = useState<Record<string, SubStatus>>({});
  const [subStatuses, setSubStatuses] = useState<Record<string, Record<string, SubStatus>>>({});
  const [expandedOffer, setExpandedOffer] = useState<string | null>(null);
  const [expandedKK, setExpandedKK] = useState<Record<string, boolean>>({});
  const [expandedKKSub, setExpandedKKSub] = useState<string | null>(null);

  const currentSubActivities = useMemo(() => {
    if (activity.clientType === 'jur' || !activity.categories) {
      return activity.subActivities;
    }
    return activity.categories[clientCategory] || [];
  }, [activity, clientCategory]);

  const handleCategoryChange = (value: string) => {
    setClientCategory(value as ClientCategory);
    setStatuses({});
    setSubStatuses({});
    setExpandedOffer(null);
    setExpandedKK({});
    setExpandedKKSub(null);
    setAddress('');
  };

  // Сброс статуса основной под-активности
  const handleResetStatus = (key: string) => {
    const newStatuses = { ...statuses };
    delete newStatuses[key];
    setStatuses(newStatuses);

    // Также сбрасываем под-офферы, если они есть
    const sa = currentSubActivities.find((a) => a.key === key);
    if (sa?.subOffers && sa.subOffers.length > 0) {
      const newSub = { ...subStatuses };
      delete newSub[key];
      setSubStatuses(newSub);
      setExpandedKK({ ...expandedKK, [key]: false });
    }

    setExpandedOffer(key); // сразу раскрываем выбор
    message.info('Выбор сброшен — выберите новый статус');
  };

  const handleStatusChange = (key: string, status: SubStatus, subOffers?: SubActivity[]) => {
    setStatuses({ ...statuses, [key]: status });
    setExpandedOffer(null);

    if (subOffers && subOffers.length > 0) {
      if (status === 'agreed') {
        setExpandedKK({ ...expandedKK, [key]: true });
      } else {
        setExpandedKK({ ...expandedKK, [key]: false });
        const newSub = { ...subStatuses };
        delete newSub[key];
        setSubStatuses(newSub);
      }
    }
  };

  // Сброс статуса под-оффера КК
  const handleResetSubStatus = (parentKey: string, subKey: string) => {
    const newSub = { ...subStatuses };
    const parentSub = { ...(newSub[parentKey] || {}) };
    delete parentSub[subKey];
    if (Object.keys(parentSub).length === 0) {
      delete newSub[parentKey];
    } else {
      newSub[parentKey] = parentSub;
    }
    setSubStatuses(newSub);
    setExpandedKKSub(subKey); // сразу раскрываем выбор
    message.info('Выбор сброшен — выберите новый статус');
  };

  const handleSubStatusChange = (parentKey: string, subKey: string, status: SubStatus) => {
    const parentSub = subStatuses[parentKey] || {};
    setSubStatuses({
      ...subStatuses,
      [parentKey]: { ...parentSub, [subKey]: status },
    });
    setExpandedKKSub(null);
  };

  const total = currentSubActivities.reduce((sum, sa) => {
    const status = statuses[sa.key];
    if (status === 'agreed') {
      if (sa.subOffers && sa.subOffers.length > 0) {
        const subSt = subStatuses[sa.key] || {};
        return sum + sa.subOffers.reduce((s, sub) => {
          return subSt[sub.key] === 'agreed' ? s + sub.rate : s;
        }, 0);
      }
      return sum + sa.rate;
    }
    if (status === 'connected' && sa.connectedRate) {
      return sum + sa.connectedRate;
    }
    return sum;
  }, 0);

  const hasDecision = Object.entries(statuses).some(([key, s]) => {
    if (s === 'agreed' || s === 'refused') return true;
    if (s === 'connected') {
      const sa = currentSubActivities.find((a) => a.key === key);
      return !!sa?.connectedRate;
    }
    return false;
  });

  const handleSave = () => {
    if (!hasDecision) {
      message.warning('Выберите хотя бы один статус (Согласен или Отказ)');
      return;
    }

    const details = currentSubActivities
      .filter((sa) => statuses[sa.key] && (statuses[sa.key] !== 'connected' || sa.connectedRate))
      .map((sa) => {
        const detail: any = {
          name: sa.name,
          status: statuses[sa.key],
          rate: sa.rate,
          amount: 0,
        };

        if (sa.subOffers && sa.subOffers.length > 0 && statuses[sa.key] === 'agreed') {
          const subSt = subStatuses[sa.key] || {};
          detail.subDetails = sa.subOffers
            .filter((sub) => subSt[sub.key] && subSt[sub.key] !== 'connected')
            .map((sub) => ({
              name: sub.name,
              status: subSt[sub.key],
              rate: sub.rate,
              amount: subSt[sub.key] === 'agreed' ? sub.rate : 0,
            }));
          detail.amount = detail.subDetails.reduce((s: number, d: any) => s + d.amount, 0);
        } else if (statuses[sa.key] === 'agreed') {
          detail.amount = sa.rate;
        } else if (statuses[sa.key] === 'connected' && sa.connectedRate) {
          detail.amount = sa.connectedRate;
        }

        return detail;
      });

    const newRecord: MeetingRecord = {
      id: Date.now().toString(),
      meetingId: meetingId.trim(),
      activityKey: activity.key,
      activityName: activity.name,
      clientCategory: activity.clientType === 'phys' ? clientCategory : null,
      date: new Date().toISOString(),
      statuses: { ...statuses },
      subStatuses: Object.keys(subStatuses).length > 0 ? { ...subStatuses } : undefined,
      total,
      details,
      address: address.trim() || undefined,
    };

    onSaveRecord(newRecord);
    message.success(`✅ Встреча ${meetingId || 'без ID'} сохранена!`);
    onBack();
  };

  const getCardColor = (status: SubStatus) => {
    if (status === 'agreed') return '#1a3a2a';
    if (status === 'refused') return '#3a1a1a';
    if (status === 'connected') return '#2a1a3a';
    return '#1e1e3a';
  };

  const getBorderColor = (status: SubStatus) => {
    if (status === 'agreed') return '#52c41a';
    if (status === 'refused') return '#ef4444';
    if (status === 'connected') return '#8b5cf6';
    return 'transparent';
  };

  const getStatusLabel = (status: SubStatus) => {
    if (status === 'agreed') return '✓ Согласен';
    if (status === 'refused') return '✗ Отказ';
    if (status === 'connected') return '— Подключено';
    return null;
  };

  const renderSubOffers = (parentSa: SubActivity) => {
    if (!parentSa.subOffers || parentSa.subOffers.length === 0) return null;
    if (!expandedKK[parentSa.key]) return null;

    const parentSubSt = subStatuses[parentSa.key] || {};

    return (
      <div style={{ marginTop: 10, paddingLeft: 8, borderLeft: `2px solid ${activity.color}` }}>
        <Text style={{ color: '#a0a0b0', fontSize: 12, display: 'block', marginBottom: 6 }}>
          <CreditCardOutlined /> Офферы по КК:
        </Text>
        {parentSa.subOffers.map((sub) => {
          const subStatus = parentSubSt[sub.key] || null;
          const isExpanded = expandedKKSub === sub.key;

          return (
            <div
              key={sub.key}
              onClick={() => {
                if (subStatus) {
                  // Если статус выбран — сбрасываем
                  handleResetSubStatus(parentSa.key, sub.key);
                } else {
                  // Если не выбран — раскрываем выбор
                  setExpandedKKSub(isExpanded ? null : sub.key);
                }
              }}
              style={{
                background: getCardColor(subStatus),
                border: `1px solid ${getBorderColor(subStatus)}`,
                borderRadius: 8,
                padding: 10,
                marginBottom: 6,
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 13, flex: 1 }}>
                  {sub.name}
                </Text>
                <Tag style={{ background: activity.color, color: '#fff', border: 'none', fontSize: 10, margin: 0 }}>
                  {sub.rate} ₽
                </Tag>
              </div>

              {subStatus && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Text style={{
                    color: subStatus === 'agreed' ? '#52c41a' : subStatus === 'refused' ? '#ef4444' : '#8b5cf6',
                    fontSize: 12, fontWeight: 'bold',
                  }}>
                    {getStatusLabel(subStatus)}
                  </Text>
                  <ReloadOutlined style={{ color: '#a0a0b0', fontSize: 10 }} />
                  <Text style={{ color: '#a0a0b0', fontSize: 10 }}>сбросить</Text>
                </div>
              )}

              {isExpanded && !subStatus && (
                <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                  <Button
                    size="small"
                    icon={<CheckOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleSubStatusChange(parentSa.key, sub.key, 'agreed'); }}
                    style={{ flex: 1, height: 32, fontSize: 11, background: '#52c41a', borderColor: '#52c41a', color: '#fff' }}
                  >
                    Согласен
                  </Button>
                  <Button
                    size="small"
                    icon={<CloseOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleSubStatusChange(parentSa.key, sub.key, 'refused'); }}
                    style={{ flex: 1, height: 32, fontSize: 11, background: '#ef4444', borderColor: '#ef4444', color: '#fff' }}
                  >
                    Отказ
                  </Button>
                  <Button
                    size="small"
                    icon={<MinusOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleSubStatusChange(parentSa.key, sub.key, 'connected'); }}
                    style={{ flex: 1, height: 32, fontSize: 11, background: '#8b5cf6', borderColor: '#8b5cf6', color: '#fff' }}
                  >
                    Подкл.
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={{ padding: 12, maxWidth: 480, margin: '0 auto', paddingBottom: 80 }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
        style={{ marginBottom: 10, background: 'transparent', color: '#a0a0b0', border: 'none', padding: 0, fontSize: 13 }}
      >
        ← Назад
      </Button>

      {/* Единая карточка */}
      <Card style={{ background: '#1e1e3a', border: 'none', marginBottom: 12 }} bodyStyle={{ padding: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: activity.color, marginRight: 8, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <Title level={4} style={{ margin: 0, color: '#fff', fontSize: 16 }}>
              {activity.name}
            </Title>
            <Text style={{ color: '#a0a0b0', fontSize: 10 }}>{activity.description}</Text>
          </div>
        </div>

        {activity.clientType === 'phys' && activity.categories && (
          <div style={{ marginBottom: 8 }}>
            <Segmented
              block
              size="small"
              value={clientCategory}
              onChange={handleCategoryChange}
              options={[
                { label: <span style={{ color: '#fff' }}>РФ</span>, value: 'rf' },
                { label: <span style={{ color: '#fff' }}>С ВНЖ</span>, value: 'vnzh' },
                { label: <span style={{ color: '#fff' }}>Без ВНЖ</span>, value: 'no_vnzh' },
              ]}
              style={{ background: '#0f0f23' }}
            />
          </div>
        )}

        {/* Поля ID и адреса */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Input
            value={meetingId}
            onChange={(e) => { if (e.target.value.length <= 20) setMeetingId(e.target.value); }}
            placeholder="ID встречи"
            maxLength={20}
            style={{
              width: 140,
              height: 32, fontSize: 12,
              background: '#0f0f23', color: '#fff',
              border: '1px solid #3a3a5a', borderRadius: 6,
            }}
            prefix={<span style={{ color: '#a0a0b0', fontSize: 11, marginRight: 4 }}>🆔</span>}
          />
          <Input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="📍 Адрес встречи"
            style={{
              flex: 1,
              height: 32, fontSize: 12,
              background: '#0f0f23', color: '#fff',
              border: '1px solid #3a3a5a', borderRadius: 6,
            }}
          />
        </div>
      </Card>

      {/* Заголовок под-активностей */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>Под-активности</Text>
        {total > 0 && (
          <Tag style={{ background: activity.color, color: '#fff', border: 'none', fontSize: 12, padding: '2px 8px' }}>
            {total.toLocaleString('ru-RU')} ₽
          </Tag>
        )}
      </div>

      {/* Список под-активностей */}
      {currentSubActivities.map((sa) => {
        const currentStatus = statuses[sa.key] || null;
        const hasSubOffers = sa.subOffers && sa.subOffers.length > 0;
        const isExpanded = expandedOffer === sa.key;

        return (
          <div key={sa.key} style={{ marginBottom: 6 }}>
            <div
              onClick={() => {
                if (currentStatus) {
                  // Если статус выбран — сбрасываем
                  handleResetStatus(sa.key);
                } else {
                  // Если не выбран — раскрываем выбор
                  setExpandedOffer(isExpanded ? null : sa.key);
                }
              }}
              style={{
                background: getCardColor(currentStatus),
                border: `1px solid ${getBorderColor(currentStatus)}`,
                borderRadius: 8,
                padding: 10,
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: 'bold', flex: 1 }}>
                  {hasSubOffers && <CreditCardOutlined style={{ marginRight: 6, color: activity.color, fontSize: 12 }} />}
                  {sa.name}
                </Text>
                {!hasSubOffers && sa.rate > 0 && (
                  <Tag style={{ background: activity.color, color: '#fff', border: 'none', fontSize: 11, margin: 0 }}>
                    {sa.rate} ₽
                  </Tag>
                )}
              </div>

              {/* Если статус выбран — показываем его + подсказку сброса */}
              {currentStatus && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Text style={{
                    color: currentStatus === 'agreed' ? '#52c41a' : currentStatus === 'refused' ? '#ef4444' : '#8b5cf6',
                    fontSize: 12, fontWeight: 'bold',
                  }}>
                    {getStatusLabel(currentStatus)}
                  </Text>
                  <ReloadOutlined style={{ color: '#a0a0b0', fontSize: 10 }} />
                  <Text style={{ color: '#a0a0b0', fontSize: 10 }}>нажмите, чтобы сбросить</Text>
                </div>
              )}

              {/* Если раскрыто и статус не выбран — показываем кнопки */}
              {isExpanded && !currentStatus && (
                <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  <Button
                    icon={<CheckOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleStatusChange(sa.key, 'agreed', sa.subOffers); }}
                    style={{ flex: 1, height: 38, fontSize: 12, background: '#52c41a', borderColor: '#52c41a', color: '#fff' }}
                  >
                    Согласен
                  </Button>
                  <Button
                    icon={<CloseOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleStatusChange(sa.key, 'refused', sa.subOffers); }}
                    style={{ flex: 1, height: 38, fontSize: 12, background: '#ef4444', borderColor: '#ef4444', color: '#fff' }}
                  >
                    Отказ
                  </Button>
                  <Button
                    icon={<MinusOutlined />}
                    onClick={(e) => { e.stopPropagation(); handleStatusChange(sa.key, 'connected', sa.subOffers); }}
                    style={{ flex: 1, height: 38, fontSize: 12, background: '#8b5cf6', borderColor: '#8b5cf6', color: '#fff' }}
                  >
                    Подключено
                  </Button>
                </div>
              )}
            </div>

            {hasSubOffers && renderSubOffers(sa)}
          </div>
        );
      })}

      <Button
        type="primary"
        size="large"
        icon={<SaveOutlined />}
        onClick={handleSave}
        disabled={!hasDecision}
        style={{
          width: '100%',
          height: 46,
          fontSize: 15,
          marginTop: 14,
          background: '#2563eb',
          border: 'none',
        }}
      >
        Сохранить встречу
      </Button>
    </div>
  );
}