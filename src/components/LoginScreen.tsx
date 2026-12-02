import { useState } from 'react';
import { Card, Typography, Button, Input, message, Segmented } from 'antd';
import {
  MailOutlined,
  LockOutlined,
  UserOutlined,
  LoginOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { Screen } from '../types';

const { Title, Text } = Typography;

interface LoginScreenProps {
  onLogin: (token: string, user: any) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:3001';

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      message.warning('Заполните email и пароль');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      message.warning('Введите ваше имя');
      return;
    }

    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body: any = { email: email.trim(), password };
      if (mode === 'register') body.full_name = fullName.trim();

      const res = await fetch(API_URL + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        message.error(data.error || 'Ошибка сервера');
        return;
      }

      // Сохраняем токен и пользователя
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      message.success(mode === 'login' ? '👋 С возвращением!' : '✅ Регистрация успешна!');
      onLogin(data.token, data.user);
    } catch (err: any) {
      message.error('Не удалось подключиться к серверу');
    } finally {
      setLoading(false);
    }
  };

  const cardStyle = {
    background: '#1e1e3a',
    border: 'none',
    marginBottom: 10,
  };

  const bodyStyle = { padding: '12px 16px' };

  const labelStyle = {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold' as const,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  };

  const inputStyle = {
    height: 44,
    fontSize: 15,
    background: '#0f0f23',
    color: '#fff',
    border: '1px solid #3a3a5a',
    borderRadius: 8,
  };

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: '0 auto', minHeight: '100vh' }}>
      {/* Шапка */}
      <div style={{ textAlign: 'center', marginBottom: 20, paddingTop: 20 }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>🔐</div>
        <Title level={3} style={{ color: '#fff', margin: 0 }}>
          {mode === 'login' ? 'Добро пожаловать!' : 'Регистрация'}
        </Title>
        <Text style={{ color: '#a0a0b0', fontSize: 13 }}>
          {mode === 'login' ? 'Войдите в свой аккаунт' : 'Создайте новый аккаунт'}
        </Text>
      </div>

      {/* Переключатель Вход / Регистрация */}
      <Card style={cardStyle} bodyStyle={{ padding: '8px 16px' }}>
        <Segmented
          block
          size="large"
          value={mode}
          onChange={(v) => setMode(v as 'login' | 'register')}
          options={[
            { label: <span style={{ color: '#fff' }}>🔐 Вход</span>, value: 'login' },
            { label: <span style={{ color: '#fff' }}>📝 Регистрация</span>, value: 'register' },
          ]}
          style={{ background: '#0f0f23' }}
        />
      </Card>

      {/* Поле имени (только при регистрации) */}
      {mode === 'register' && (
        <Card style={{ ...cardStyle, borderLeft: '3px solid #8b5cf6' }} bodyStyle={bodyStyle}>
          <label style={labelStyle}>
            <UserOutlined style={{ color: '#8b5cf6', fontSize: 14 }} />
            Ваше имя
          </label>
          <Input
            size="large"
            placeholder="Майоров Пётр"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            style={inputStyle}
            prefix={<UserOutlined style={{ color: '#a0a0b0' }} />}
          />
        </Card>
      )}

      {/* Email */}
      <Card style={{ ...cardStyle, borderLeft: '3px solid #2563eb' }} bodyStyle={bodyStyle}>
        <label style={labelStyle}>
          <MailOutlined style={{ color: '#2563eb', fontSize: 14 }} />
          Email
        </label>
        <Input
          size="large"
          placeholder="petr@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
          prefix={<MailOutlined style={{ color: '#a0a0b0' }} />}
        />
      </Card>

      {/* Пароль */}
      <Card style={{ ...cardStyle, borderLeft: '3px solid #10b981' }} bodyStyle={bodyStyle}>
        <label style={labelStyle}>
          <LockOutlined style={{ color: '#10b981', fontSize: 14 }} />
          Пароль
        </label>
        <Input.Password
          size="large"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
          prefix={<LockOutlined style={{ color: '#a0a0b0' }} />}
        />
      </Card>

      {/* Кнопка */}
      <Button
        type="primary"
        size="large"
        loading={loading}
        onClick={handleSubmit}
        style={{
          width: '100%',
          height: 56,
          fontSize: 17,
          fontWeight: 'bold',
          background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
          border: 'none',
          borderRadius: 12,
          marginTop: 12,
          marginBottom: 20,
          boxShadow: '0 4px 20px rgba(37, 99, 235, 0.4)',
        }}
        icon={mode === 'login' ? <LoginOutlined /> : <UserAddOutlined />}
      >
        {mode === 'login' ? 'ВОЙТИ' : 'ЗАРЕГИСТРИРОВАТЬСЯ'}
      </Button>

      {/* Подпись */}
      <div style={{ textAlign: 'center' }}>
        <Text style={{ color: '#3a3a5a', fontSize: 11 }}>
          Ozon Calc · Версия 1.0
        </Text>
      </div>
    </div>
  );
}