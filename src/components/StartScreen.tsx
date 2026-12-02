import { useState } from 'react';
import { Card, Typography, Button, InputNumber, Input, message } from 'antd';
import {
  UserOutlined,
  BankFilled,
  PhoneOutlined,
  TeamOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { DailyPlan } from '../types';
import { getTodayKey } from '../utils/storage';

const { Text } = Typography;

interface StartScreenProps {
  onStart: (plan: DailyPlan) => void;
}

export default function StartScreen({ onStart }: StartScreenProps) {
  const [assignedPhys, setAssignedPhys] = useState<number | undefined>(undefined);
  const [assignedJur, setAssignedJur] = useState<number | undefined>(undefined);
  const [calledCount, setCalledCount] = useState<number | undefined>(undefined);
  const [readyCount, setReadyCount] = useState<number | undefined>(undefined);
  const [startAddress, setStartAddress] = useState<string>('');

  const handleStart = () => {
    const phys = assignedPhys ?? 0;
    const jur = assignedJur ?? 0;

    if (phys + jur === 0) {
      message.warning('Введите хотя бы одну встречу (Физ или Юр)');
      return;
    }
    if (!startAddress.trim()) {
      message.warning('Укажите адрес отправления');
      return;
    }

    const plan: DailyPlan = {
      date: getTodayKey(),
      assignedPhys: phys,
      assignedJur: jur,
      calledCount: calledCount ?? 0,
      readyCount: readyCount ?? 0,
      startAddress: startAddress.trim(),
    };

    onStart(plan);
  };

  const cardStyle = {
    background: '#1e1e3a',
    border: 'none',
    borderLeft: '3px solid #2563eb',
    marginBottom: 8,
  };

  // Компактная карточка — одна строка: текст | поле | подпись
  const bodyStyle = { padding: '10px 14px' };

  const labelStyle = {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold' as const,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  };

  const hintStyle = {
    color: '#a0a0b0',
    fontSize: 10,
    display: 'block',
  };

  const inputNumberStyle = {
    width: 80,
    height: 38,
    fontSize: 17,
    textAlign: 'center' as const,
    background: '#0f0f23',
    color: '#fff',
    border: '1px solid #3a3a5a',
  };

  const unitTextStyle = {
    color: '#a0a0b0',
    fontSize: 12,
    whiteSpace: 'nowrap' as const,
  };

  // Общий стиль для строки карточки: 3 колонки
  const rowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  };

  // Левая часть (текст) — занимает всё свободное место
  const leftStyle = {
    flex: 1,
    minWidth: 0,
  };

  // Центральная часть (поле) — фиксированная ширина
  const centerStyle = {
    flexShrink: 0,
  };

  // Правая часть (подпись) — фиксированная ширина
  const rightStyle = {
    width: 70,
    textAlign: 'right' as const,
    flexShrink: 0,
  };

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', minHeight: '100vh' }}>
      {/* Физ лица */}
      <Card style={cardStyle} bodyStyle={bodyStyle}>
        <div style={rowStyle}>
          <div style={leftStyle}>
            <label style={labelStyle}>
              <UserOutlined style={{ color: '#2563eb', fontSize: 14 }} />
              Назначено Физ лиц
            </label>
            <Text style={hintStyle}>Сколько встреч с физ. лицами назначено</Text>
          </div>
          <div style={centerStyle}>
            <InputNumber
              min={0}
              max={100}
              size="large"
              value={assignedPhys}
              onChange={(v) => setAssignedPhys(v ?? undefined)}
              style={inputNumberStyle}
              placeholder="—"
            />
          </div>
          <div style={rightStyle}>
            <Text style={unitTextStyle}>встреч</Text>
          </div>
        </div>
      </Card>

      {/* Юр лица */}
      <Card style={{ ...cardStyle, borderLeftColor: '#fa8c16' }} bodyStyle={bodyStyle}>
        <div style={rowStyle}>
          <div style={leftStyle}>
            <label style={labelStyle}>
              <BankFilled style={{ color: '#fa8c16', fontSize: 14 }} />
              Назначено Юр лиц
            </label>
            <Text style={hintStyle}>Сколько встреч с юр. лицами назначено</Text>
          </div>
          <div style={centerStyle}>
            <InputNumber
              min={0}
              max={100}
              size="large"
              value={assignedJur}
              onChange={(v) => setAssignedJur(v ?? undefined)}
              style={inputNumberStyle}
              placeholder="—"
            />
          </div>
          <div style={rightStyle}>
            <Text style={unitTextStyle}>встреч</Text>
          </div>
        </div>
      </Card>

      {/* Прозвон */}
      <Card style={{ ...cardStyle, borderLeftColor: '#10b981' }} bodyStyle={bodyStyle}>
        <div style={rowStyle}>
          <div style={leftStyle}>
            <label style={labelStyle}>
              <PhoneOutlined style={{ color: '#10b981', fontSize: 14 }} />
              Прозвонил клиентов
            </label>
            <Text style={hintStyle}>Сколько клиентов удалось прозвонить</Text>
          </div>
          <div style={centerStyle}>
            <InputNumber
              min={0}
              max={200}
              size="large"
              value={calledCount}
              onChange={(v) => setCalledCount(v ?? undefined)}
              style={inputNumberStyle}
              placeholder="—"
            />
          </div>
          <div style={rightStyle}>
            <Text style={unitTextStyle}>клиентов</Text>
          </div>
        </div>
      </Card>

      {/* Готовы встретиться */}
      <Card style={{ ...cardStyle, borderLeftColor: '#8b5cf6' }} bodyStyle={bodyStyle}>
        <div style={rowStyle}>
          <div style={leftStyle}>
            <label style={labelStyle}>
              <TeamOutlined style={{ color: '#8b5cf6', fontSize: 14 }} />
              Готовы встретиться
            </label>
            <Text style={hintStyle}>Сколько клиентов согласились на встречу</Text>
          </div>
          <div style={centerStyle}>
            <InputNumber
              min={0}
              max={200}
              size="large"
              value={readyCount}
              onChange={(v) => setReadyCount(v ?? undefined)}
              style={inputNumberStyle}
              placeholder="—"
            />
          </div>
          <div style={rightStyle}>
            <Text style={unitTextStyle}>клиентов</Text>
          </div>
        </div>
      </Card>

      {/* Адрес отправления */}
      <Card style={{ ...cardStyle, borderLeftColor: '#ec4899' }} bodyStyle={bodyStyle}>
        <label style={labelStyle}>
          <HomeOutlined style={{ color: '#ec4899', fontSize: 14 }} />
          Адрес отправления (дом)
        </label>
        <Text style={hintStyle}>Откуда выезжаете на маршрут</Text>
        <Input
          size="large"
          placeholder="г. Самара, ул. Ленина, д. 1"
          value={startAddress}
          onChange={(e) => setStartAddress(e.target.value)}
          style={{
            background: '#0f0f23',
            color: '#fff',
            border: '1px solid #3a3a5a',
            height: 44,
            fontSize: 14,
          }}
        />
      </Card>

      {/* Кнопка ПОЕХАЛИ */}
      <Button
        type="primary"
        size="large"
        onClick={handleStart}
        style={{
          width: '100%',
          height: 56,
          fontSize: 18,
          fontWeight: 'bold',
          background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
          border: 'none',
          borderRadius: 12,
          marginTop: 12,
          marginBottom: 20,
          boxShadow: '0 4px 20px rgba(37, 99, 235, 0.4)',
        }}
      >
        ПОЕХАЛИ
      </Button>
    </div>
  );
}