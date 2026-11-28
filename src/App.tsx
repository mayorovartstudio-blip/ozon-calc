import { useState } from 'react';
import { Table, InputNumber, Card, Typography, Space, Divider } from 'antd';
import { CalculatorOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const programs = [
  { key: '1', name: 'Холостые выезды B2C', rate: 92 },
  { key: '2', name: 'Холостые выезды B2B', rate: 210 },
  { key: '3', name: 'Свободные продажи B2C', rate: 167 },
  { key: '4', name: 'Свободные продажи B2B', rate: 210 },
  { key: '5', name: 'Подключил бухгалтерию', rate: 500 },
  { key: '6', name: 'Подключил Ролевая модель', rate: 500 },
  { key: '7', name: 'Добавил магазин в аналитике', rate: 500 },
  { key: '8', name: 'B2B покупка', rate: 400 },
  { key: '9', name: 'Настройка планшетов в ПВЗ (в границах)', rate: 500 },
  { key: '10', name: 'Настройка планшетов в ПВЗ (за пределами)', rate: 500 },
  { key: '11', name: 'Страхование', rate: 80 },
  { key: '12', name: 'Премиум', rate: 115 },
  { key: '13', name: 'Кросс РКО', rate: 1724 },
  { key: '14', name: 'Кросс БК', rate: 115 },
  { key: '15', name: 'Кросс БК ЮЛ', rate: 115 },
  { key: '16', name: 'TRV дебетовые', rate: 252 },
  { key: '17', name: 'TRV бизнес карта', rate: 400 },
  { key: '18', name: 'TRV CROSS', rate: 385 },
  { key: '19', name: 'B2C залогин до', rate: 167 },
  { key: '20', name: 'B2C залогин в день', rate: 184 },
  { key: '21', name: 'B2B логин', rate: 415 },
  { key: '22', name: 'Активация бизнес карты', rate: 415 },
];

function App() {
  const [counts, setCounts] = useState<Record<string, number>>({});

  const columns = [
    { title: '№', dataIndex: 'key', width: 60 },
    { title: 'Статья дохода', dataIndex: 'name' },
    {
      title: 'Ставка, ₽',
      dataIndex: 'rate',
      width: 120,
      render: (rate: number) => `${rate.toLocaleString('ru-RU')} ₽`,
    },
    {
      title: 'Количество',
      key: 'count',
      width: 150,
      render: (_: any, record: any) => (
        <InputNumber
          min={0}
          value={counts[record.key] || 0}
          onChange={(value) =>
            setCounts({ ...counts, [record.key]: value || 0 })
          }
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: 'Сумма, ₽',
      key: 'amount',
      width: 130,
      render: (_: any, record: any) => {
        const count = counts[record.key] || 0;
        const amount = count * record.rate;
        return amount > 0 ? `${amount.toLocaleString('ru-RU')} ₽` : '—';
      },
    },
  ];

  const total = programs.reduce(
    (sum, p) => sum + (counts[p.key] || 0) * p.rate,
    0
  );

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space>
            <CalculatorOutlined style={{ fontSize: 32, color: '#1890ff' }} />
            <div>
              <Title level={2} style={{ margin: 0 }}>
                Калькулятор ЗП представителя
              </Title>
              <Text type="secondary">Ozon Bank • Октябрь 2026</Text>
            </div>
          </Space>
        </Card>

        <Card>
          <Table
            columns={columns}
            dataSource={programs}
            pagination={false}
            bordered
            size="middle"
            footer={() => (
              <div
                style={{
                  textAlign: 'right',
                  fontSize: 20,
                  fontWeight: 'bold',
                  color: '#1890ff',
                }}
              >
                ИТОГО: {total.toLocaleString('ru-RU')} ₽
              </div>
            )}
          />
        </Card>

        <Card>
          <Title level={4}>Итоговая премия</Title>
          <Divider />
          <div style={{ textAlign: 'center' }}>
            <Text style={{ fontSize: 16 }}>Базовая выработка (без KPI):</Text>
            <br />
            <Text
              strong
              style={{ fontSize: 36, color: '#52c41a', marginTop: 16 }}
            >
              {total.toLocaleString('ru-RU')} ₽
            </Text>
          </div>
        </Card>
      </Space>
    </div>
  );
}

export default App;