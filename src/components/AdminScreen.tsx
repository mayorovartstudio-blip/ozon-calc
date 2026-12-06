import { useState, useEffect } from 'react';
import {
  Card,
  Typography,
  Button,
  Input,
  Select,
  Tag,
  Table,
  Modal,
  message,
  Tabs,
  Space,
  ConfigProvider,
  theme,
} from 'antd';
import {
  UserOutlined,
  TeamOutlined,
  SettingOutlined,
  UserAddOutlined,
  EditOutlined,
  DeleteOutlined,
  LockOutlined,
  UnlockOutlined,
  CopyOutlined,
  CalculatorOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { Option } = Select;

const API_URL = 'http://localhost:3001';

interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  role_id: number;
  role_name: string;
  group_id: number | null;
  group_name: string | null;
  is_active: boolean;
}

interface AdminGroup {
  id: number;
  name: string;
  leader_id: number | null;
  leader_name: string | null;
  members_count: number;
}

interface KpiItem {
  id: number;
  activity_key: string;
  activity_name: string;
  base_rate: number;
  phys_target: number;
  jur_target: number;
  is_active: boolean;
}

interface KpiCoefficient {
  id: number;
  cr_code: string;
  cr_name: string;
  sub_activity_key: string;
  threshold: number;
  coefficient: number;
  min_transaction: number | null;
  maturity_days: number | null;
  is_active: boolean;
}

interface LeaderKpi {
  id: number;
  cr_code: string;
  cr_name: string;
  sub_activity_key: string;
  min_threshold: number;
  coefficient: number;
  is_active: boolean;
}

interface QualityCoefficient {
  id: number;
  metric_type: string;
  min_value: number;
  max_value: number | null;
  coefficient: number;
  is_active: boolean;
}

interface AdminScreenProps {
  onBack: () => void;
}

export default function AdminScreen({ onBack }: AdminScreenProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [kpi, setKpi] = useState<KpiItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Коэффициенты
  const [kpiCoefficients, setKpiCoefficients] = useState<KpiCoefficient[]>([]);
  const [leaderKpi, setLeaderKpi] = useState<LeaderKpi[]>([]);
  const [qualityCoefficients, setQualityCoefficients] = useState<QualityCoefficient[]>([]);

  // Регистрация
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState(3);
  const [inviteGroup, setInviteGroup] = useState<number | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [lastCreatedEmail, setLastCreatedEmail] = useState<string | null>(null);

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
      const [usersRes, groupsRes, kpiRes, coeffRes] = await Promise.all([
        fetch(`${API_URL}/admin/users`, { headers: authHeaders() }),
        fetch(`${API_URL}/admin/groups`, { headers: authHeaders() }),
        fetch(`${API_URL}/admin/kpi`, { headers: authHeaders() }),
        fetch(`${API_URL}/admin/coefficients`, { headers: authHeaders() }),
      ]);
      const [usersData, groupsData, kpiData, coeffData] = await Promise.all([
        usersRes.json(),
        groupsRes.json(),
        kpiRes.json(),
        coeffRes.json(),
      ]);
      setUsers(usersData.users || []);
      setGroups(groupsData.groups || []);
      setKpi(kpiData.kpi || []);
      setKpiCoefficients(coeffData.kpi || []);
      setLeaderKpi(coeffData.leader || []);
      setQualityCoefficients(coeffData.quality || []);
    } catch (err) {
      console.error('Ошибка загрузки:', err);
      message.error('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // === ПОЛЬЗОВАТЕЛИ ===
  const changeRole = async (userId: number, roleId: number) => {
    try {
      await fetch(`${API_URL}/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ role_id: roleId }),
      });
      message.success('Роль изменена');
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  const toggleBlock = async (userId: number, isActive: boolean) => {
    try {
      await fetch(`${API_URL}/admin/users/${userId}/block`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ is_active: !isActive }),
      });
      message.success(isActive ? 'Пользователь заблокирован' : 'Разблокирован');
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  const assignGroup = async (userId: number, groupId: number | null) => {
    try {
      await fetch(`${API_URL}/admin/users/${userId}/group`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ group_id: groupId }),
      });
      message.success('Группа назначена');
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  // === ГРУППЫ ===
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupLeader, setNewGroupLeader] = useState<number | null>(null);

  const createGroup = async () => {
    if (!newGroupName.trim()) return message.warning('Введите название группы');
    try {
      await fetch(`${API_URL}/admin/groups`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ name: newGroupName, leader_id: newGroupLeader }),
      });
      message.success('Группа создана');
      setNewGroupName('');
      setNewGroupLeader(null);
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  const deleteGroup = async (groupId: number) => {
    Modal.confirm({
      title: 'Удалить группу?',
      content: 'Все участники будут отвязаны от группы',
      okText: 'Удалить',
      okType: 'danger',
      onOk: async () => {
        try {
          await fetch(`${API_URL}/admin/groups/${groupId}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          message.success('Группа удалена');
          loadData();
        } catch {
          message.error('Ошибка');
        }
      },
    });
  };

  // === KPI ===
  const [editingKpi, setEditingKpi] = useState<KpiItem | null>(null);

  const updateKpiField = (
    item: KpiItem,
    field: 'base_rate' | 'phys_target' | 'jur_target',
    value: number
  ) => {
    const current = editingKpi && editingKpi.id === item.id ? editingKpi : item;
    setEditingKpi({ ...current, [field]: value });
  };

  const saveKpi = async () => {
    if (!editingKpi) return;
    try {
      await fetch(`${API_URL}/admin/kpi/${editingKpi.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          base_rate: editingKpi.base_rate,
          phys_target: editingKpi.phys_target,
          jur_target: editingKpi.jur_target,
          is_active: editingKpi.is_active,
        }),
      });
      message.success('KPI обновлён');
      setEditingKpi(null);
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  // === КОЭФФИЦИЕНТЫ ===
  const [editingKpiCoeff, setEditingKpiCoeff] = useState<KpiCoefficient | null>(null);
  const [editingLeaderKpi, setEditingLeaderKpi] = useState<LeaderKpi | null>(null);
  const [editingQuality, setEditingQuality] = useState<QualityCoefficient | null>(null);

  const saveKpiCoefficient = async () => {
    if (!editingKpiCoeff) return;
    try {
      await fetch(`${API_URL}/admin/coefficients/kpi/${editingKpiCoeff.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          threshold: editingKpiCoeff.threshold,
          coefficient: editingKpiCoeff.coefficient,
          min_transaction: editingKpiCoeff.min_transaction,
          maturity_days: editingKpiCoeff.maturity_days,
        }),
      });
      message.success('KPI коэффициент обновлён');
      setEditingKpiCoeff(null);
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  const saveLeaderKpi = async () => {
    if (!editingLeaderKpi) return;
    try {
      await fetch(`${API_URL}/admin/coefficients/leader/${editingLeaderKpi.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          min_threshold: editingLeaderKpi.min_threshold,
          coefficient: editingLeaderKpi.coefficient,
        }),
      });
      message.success('Коэффициент руководителя обновлён');
      setEditingLeaderKpi(null);
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  const saveQualityCoefficient = async () => {
    if (!editingQuality) return;
    try {
      await fetch(`${API_URL}/admin/coefficients/quality/${editingQuality.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          min_value: editingQuality.min_value,
          max_value: editingQuality.max_value,
          coefficient: editingQuality.coefficient,
        }),
      });
      message.success('Коэффициент качества обновлён');
      setEditingQuality(null);
      loadData();
    } catch {
      message.error('Ошибка');
    }
  };

  // === РЕГИСТРАЦИЯ ===
  const inviteUser = async () => {
    if (!inviteEmail.trim()) return message.warning('Введите email');
    try {
      const res = await fetch(`${API_URL}/admin/users/invite`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          email: inviteEmail,
          full_name: inviteName,
          role_id: inviteRole,
          group_id: inviteGroup,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLastCreatedEmail(data.email);
        setGeneratedPassword(data.password);
        message.success(`Пользователь ${data.email} создан`);
        setInviteEmail('');
        setInviteName('');
        loadData();
      } else {
        message.error(data.error || 'Ошибка');
      }
    } catch {
      message.error('Ошибка');
    }
  };

  const copyPassword = () => {
    if (generatedPassword) {
      navigator.clipboard.writeText(generatedPassword);
      message.success('Пароль скопирован');
    }
  };

  // === КОЛОНКИ ТАБЛИЦЫ ПОЛЬЗОВАТЕЛЕЙ ===
  const userColumns: ColumnsType<AdminUser> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: 'Имя', dataIndex: 'full_name', key: 'full_name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    {
      title: 'Роль',
      key: 'role',
      render: (_, record) => (
        <Select
          value={record.role_id}
          onChange={(val) => changeRole(record.id, val)}
          style={{ width: 150 }}
          size="small"
        >
          <Option value={1}>Администратор</Option>
          <Option value={2}>Руководитель</Option>
          <Option value={3}>Представитель</Option>
        </Select>
      ),
    },
    {
      title: 'Группа',
      key: 'group',
      render: (_, record) => (
        <Select
          value={record.group_id ?? undefined}
          onChange={(val) => assignGroup(record.id, val ?? null)}
          style={{ width: 170 }}
          size="small"
          allowClear
          placeholder="Без группы"
        >
          {groups.map((g) => (
            <Option key={g.id} value={g.id}>{g.name}</Option>
          ))}
        </Select>
      ),
    },
    {
      title: 'Статус',
      key: 'status',
      render: (_, record) => (
        <Tag color={record.is_active ? 'green' : 'red'}>
          {record.is_active ? 'Активен' : 'Заблокирован'}
        </Tag>
      ),
    },
    {
      title: 'Действия',
      key: 'actions',
      render: (_, record) => (
        <Button
          icon={record.is_active ? <LockOutlined /> : <UnlockOutlined />}
          size="small"
          onClick={() => toggleBlock(record.id, record.is_active)}
        >
          {record.is_active ? 'Блок' : 'Разблок'}
        </Button>
      ),
    },
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorBgContainer: '#1e1e3a',
          colorBorder: '#3a3a5a',
          colorText: '#ffffff',
        },
        components: {
          Tabs: {
            itemColor: '#a0a0b0',
            itemSelectedColor: '#ffffff',
            inkBarColor: '#3b82f6',
          },
          Table: {
            headerBg: '#1a1a2e',
            headerColor: '#a0a0b0',
            rowHoverBg: '#25254a',
          },
        },
      }}
    >
      <div style={{ padding: 16, maxWidth: 1200, margin: '0 auto' }}>
        <Button
          onClick={onBack}
          style={{ marginBottom: 16, background: 'transparent', color: '#a0a0b0', border: 'none' }}
        >
          ← На главную
        </Button>

        <Title level={3} style={{ color: '#fff' }}>
          <SettingOutlined style={{ marginRight: 12 }} />
          Панель администратора
        </Title>

        <Tabs
          defaultActiveKey="users"
          items={[
            {
              key: 'users',
              label: <span style={{ color: '#fff' }}><UserOutlined /> Пользователи</span>,
              children: (
                <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}>
                  <Table
                    columns={userColumns}
                    dataSource={users}
                    rowKey="id"
                    loading={loading}
                    pagination={false}
                    size="small"
                  />
                </Card>
              ),
            },
            {
              key: 'groups',
              label: <span style={{ color: '#fff' }}><TeamOutlined /> Группы</span>,
              children: (
                <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}>
                  <Space style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <Input
                      placeholder="Название группы"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      style={{ width: 200 }}
                    />
                    <Select
                      placeholder="Руководитель"
                      value={newGroupLeader ?? undefined}
                      onChange={(val) => setNewGroupLeader(val ?? null)}
                      style={{ width: 200 }}
                      allowClear
                    >
                      {users.filter((u) => u.role_id === 2).map((u) => (
                        <Option key={u.id} value={u.id}>{u.full_name}</Option>
                      ))}
                    </Select>
                    <Button type="primary" onClick={createGroup}>
                      + Создать группу
                    </Button>
                  </Space>

                  {groups.map((g) => (
                    <Card
                      key={g.id}
                      style={{ background: '#0f0f23', border: '1px solid #3a3a5a', marginBottom: 8 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <Text strong style={{ color: '#fff', fontSize: 15 }}>{g.name}</Text>
                          <div style={{ color: '#a0a0b0', fontSize: 12, marginTop: 4 }}>
                            Руководитель: {g.leader_name || '—'} · Участников: {g.members_count}
                          </div>
                        </div>
                        <Button
                          icon={<DeleteOutlined />}
                          danger
                          size="small"
                          onClick={() => deleteGroup(g.id)}
                        >
                          Удалить
                        </Button>
                      </div>
                    </Card>
                  ))}
                </Card>
              ),
            },
            {
              key: 'kpi',
              label: <span style={{ color: '#fff' }}><SettingOutlined /> KPI и тарифы</span>,
              children: (
                <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}>
                  {kpi.map((item) => {
                    const current = editingKpi && editingKpi.id === item.id ? editingKpi : item;
                    return (
                      <Card
                        key={item.id}
                        onClick={() => setEditingKpi(current)}
                        style={{
                          background: '#0f0f23',
                          border: editingKpi?.id === item.id ? '1px solid #3b82f6' : '1px solid #3a3a5a',
                          marginBottom: 12,
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <Text strong style={{ color: '#fff', fontSize: 16 }}>
                            {item.activity_name}
                          </Text>
                          <Tag color={item.is_active ? 'green' : 'red'}>
                            {item.is_active ? 'Активен' : 'Отключён'}
                          </Tag>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Ставка (₽)</Text>
                            <Input
                              type="number"
                              value={current.base_rate}
                              onChange={(e) => updateKpiField(item, 'base_rate', Number(e.target.value))}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Цель физ.</Text>
                            <Input
                              type="number"
                              value={current.phys_target}
                              onChange={(e) => updateKpiField(item, 'phys_target', Number(e.target.value))}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Цель юр.</Text>
                            <Input
                              type="number"
                              value={current.jur_target}
                              onChange={(e) => updateKpiField(item, 'jur_target', Number(e.target.value))}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                        </div>
                        {editingKpi?.id === item.id && (
                          <Button
                            type="primary"
                            size="small"
                            style={{ marginTop: 12 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              saveKpi();
                            }}
                          >
                            Сохранить
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </Card>
              ),
            },
            {
              key: 'coefficients',
              label: <span style={{ color: '#fff' }}><CalculatorOutlined /> Коэффициенты</span>,
              children: (
                <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}>
                  {/* === ИНДИВИДУАЛЬНЫЕ KPI === */}
                  <Title level={5} style={{ color: '#fff' }}>
                    📊 Индивидуальные KPI (CR показатели)
                    <Tag color="blue" style={{ marginLeft: 12 }}>{kpiCoefficients.length} показателей</Tag>
                  </Title>
                  {kpiCoefficients.map((item) => {
                    const current = editingKpiCoeff && editingKpiCoeff.id === item.id ? editingKpiCoeff : item;
                    return (
                      <Card
                        key={item.id}
                        style={{
                          background: '#0f0f23',
                          border: editingKpiCoeff?.id === item.id ? '1px solid #3b82f6' : '1px solid #3a3a5a',
                          marginBottom: 8,
                        }}
                        bodyStyle={{ padding: '12px 16px' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <Text strong style={{ color: '#fff', fontSize: 14 }}>
                            {item.cr_code} — {item.cr_name}
                          </Text>
                          <Tag color="blue">{item.sub_activity_key}</Tag>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8 }}>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Порог (%)</Text>
                            <Input
                              type="number"
                              value={current.threshold}
                              onChange={(e) => setEditingKpiCoeff({ ...current, threshold: Number(e.target.value) })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Коэффициент</Text>
                            <Input
                              type="number"
                              step="0.01"
                              value={current.coefficient}
                              onChange={(e) => setEditingKpiCoeff({ ...current, coefficient: Number(e.target.value) })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Мин. транзакция (₽)</Text>
                            <Input
                              type="number"
                              value={current.min_transaction ?? ''}
                              onChange={(e) => setEditingKpiCoeff({ ...current, min_transaction: e.target.value ? Number(e.target.value) : null })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Срок вызревания (дн)</Text>
                            <Input
                              type="number"
                              value={current.maturity_days ?? ''}
                              onChange={(e) => setEditingKpiCoeff({ ...current, maturity_days: e.target.value ? Number(e.target.value) : null })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                        </div>
                        {editingKpiCoeff?.id === item.id && (
                          <Button
                            type="primary"
                            size="small"
                            style={{ marginTop: 8 }}
                            onClick={saveKpiCoefficient}
                          >
                            Сохранить
                          </Button>
                        )}
                      </Card>
                    );
                  })}

                  {/* === КОЭФФИЦИЕНТЫ РУКОВОДИТЕЛЯ === */}
                  <Title level={5} style={{ color: '#fff', marginTop: 24 }}>
                    👔 Коэффициенты руководителя
                    <Tag color="purple" style={{ marginLeft: 12 }}>{leaderKpi.length} показателей</Tag>
                  </Title>
                  {leaderKpi.map((item) => {
                    const current = editingLeaderKpi && editingLeaderKpi.id === item.id ? editingLeaderKpi : item;
                    return (
                      <Card
                        key={item.id}
                        style={{
                          background: '#0f0f23',
                          border: editingLeaderKpi?.id === item.id ? '1px solid #8b5cf6' : '1px solid #3a3a5a',
                          marginBottom: 8,
                        }}
                        bodyStyle={{ padding: '12px 16px' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <Text strong style={{ color: '#fff', fontSize: 14 }}>
                            {item.cr_code} — {item.cr_name}
                          </Text>
                          <Tag color="purple">{item.sub_activity_key}</Tag>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Мин. порог (%)</Text>
                            <Input
                              type="number"
                              value={current.min_threshold}
                              onChange={(e) => setEditingLeaderKpi({ ...current, min_threshold: Number(e.target.value) })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                          <div>
                            <Text style={{ color: '#a0a0b0', fontSize: 11 }}>Коэффициент</Text>
                            <Input
                              type="number"
                              step="0.01"
                              value={current.coefficient}
                              onChange={(e) => setEditingLeaderKpi({ ...current, coefficient: Number(e.target.value) })}
                              style={{ marginTop: 4 }}
                            />
                          </div>
                        </div>
                        {editingLeaderKpi?.id === item.id && (
                          <Button
                            type="primary"
                            size="small"
                            style={{ marginTop: 8 }}
                            onClick={saveLeaderKpi}
                          >
                            Сохранить
                          </Button>
                        )}
                      </Card>
                    );
                  })}

                  {/* === КОЭФФИЦИЕНТЫ КАЧЕСТВА (ОТКЛЮЧЕНЫ) === */}
                  {qualityCoefficients.filter(q => q.is_active).length === 0 && (
                    <>
                      <Title level={5} style={{ color: '#fff', marginTop: 24 }}>
                        📞 Коэффициенты качества
                        <Tag color="orange" style={{ marginLeft: 12 }}>Отключено</Tag>
                      </Title>
                      <Card style={{ background: '#0f0f23', border: '1px solid #3a3a5a', marginBottom: 8 }} bodyStyle={{ padding: '12px 16px' }}>
                        <Text style={{ color: '#a0a0b0', fontSize: 13 }}>
                          ⚠️ Коэффициенты качества (оценка переговоров и CSAT) отключены — нет доступа к данным.
                          В расчёт премии не включаются (коэффициент = 1.0).
                        </Text>
                      </Card>
                    </>
                  )}

                  {qualityCoefficients.filter(q => q.is_active).length > 0 && (
                    <>
                      <Title level={5} style={{ color: '#fff', marginTop: 24 }}>
                        📞 Коэффициенты качества
                      </Title>
                      {qualityCoefficients.filter(q => q.is_active).map((item) => {
                        const current = editingQuality && editingQuality.id === item.id ? editingQuality : item;
                        return (
                          <Card
                            key={item.id}
                            style={{
                              background: '#0f0f23',
                              border: editingQuality?.id === item.id ? '1px solid #10b981' : '1px solid #3a3a5a',
                              marginBottom: 8,
                            }}
                            bodyStyle={{ padding: '12px 16px' }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <Text strong style={{ color: '#fff', fontSize: 14 }}>
                                {item.metric_type === 'call_quality' ? '📞 Оценка переговоров' : '⭐ CSAT рейтинг'}
                              </Text>
                              <Tag color="green">{item.coefficient}</Tag>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                              <div>
                                <Text style={{ color: '#a0a0b0', fontSize: 11 }}>От (%)</Text>
                                <Input
                                  type="number"
                                  value={current.min_value}
                                  onChange={(e) => setEditingQuality({ ...current, min_value: Number(e.target.value) })}
                                  style={{ marginTop: 4 }}
                                />
                              </div>
                              <div>
                                <Text style={{ color: '#a0a0b0', fontSize: 11 }}>До (%)</Text>
                                <Input
                                  type="number"
                                  value={current.max_value ?? ''}
                                  onChange={(e) => setEditingQuality({ ...current, max_value: e.target.value ? Number(e.target.value) : null })}
                                  style={{ marginTop: 4 }}
                                />
                              </div>
                            </div>
                            {editingQuality?.id === item.id && (
                              <Button
                                type="primary"
                                size="small"
                                style={{ marginTop: 8 }}
                                onClick={saveQualityCoefficient}
                              >
                                Сохранить
                              </Button>
                            )}
                          </Card>
                        );
                      })}
                    </>
                  )}
                </Card>
              ),
            },
            {
              key: 'invite',
              label: <span style={{ color: '#fff' }}><UserAddOutlined /> Регистрация</span>,
              children: (
                <Card style={{ background: '#1e1e3a', border: '1px solid #3a3a5a' }}>
                  <Title level={5} style={{ color: '#fff' }}>Создать нового пользователя</Title>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400 }}>
                    <Input
                      placeholder="Email *"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                    <Input
                      placeholder="Имя (необязательно)"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                    />
                    <Select
                      value={inviteRole}
                      onChange={setInviteRole}
                      style={{ width: '100%' }}
                    >
                      <Option value={1}>Администратор</Option>
                      <Option value={2}>Руководитель</Option>
                      <Option value={3}>Представитель</Option>
                    </Select>
                    <Select
                      placeholder="Группа (необязательно)"
                      value={inviteGroup ?? undefined}
                      onChange={(val) => setInviteGroup(val ?? null)}
                      style={{ width: '100%' }}
                      allowClear
                    >
                      {groups.map((g) => (
                        <Option key={g.id} value={g.id}>{g.name}</Option>
                      ))}
                    </Select>
                    <Button type="primary" onClick={inviteUser}>
                      <UserAddOutlined /> Зарегистрировать
                    </Button>
                  </div>

                  {generatedPassword && lastCreatedEmail && (
                    <Card
                      style={{
                        background: '#10b98120',
                        border: '1px solid #10b981',
                        marginTop: 20,
                      }}
                    >
                      <Text style={{ color: '#10b981', fontWeight: 'bold' }}>
                        ✅ Пользователь создан!
                      </Text>
                      <div style={{ marginTop: 8 }}>
                        <Text style={{ color: '#fff' }}>Email: {lastCreatedEmail}</Text>
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Text style={{ color: '#fff', fontFamily: 'monospace', fontSize: 16 }}>
                          Пароль: {generatedPassword}
                        </Text>
                        <Button icon={<CopyOutlined />} size="small" onClick={copyPassword}>
                          Скопировать
                        </Button>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <Text style={{ color: '#a0a0b0', fontSize: 12 }}>
                          ⚠️ Отправка на email будет подключена после настройки SMTP
                        </Text>
                      </div>
                    </Card>
                  )}
                </Card>
              ),
            },
          ]}
        />
      </div>
    </ConfigProvider>
  );
}