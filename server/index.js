const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Логирование подключения
console.log('=== ЗАПУСК СЕРВЕРА ===');
console.log('PORT:', PORT);
console.log('DB_NAME:', process.env.DB_NAME);

// Роуты авторизации
app.use('/auth', require('./routes/auth'));

// Роуты данных (планы, встречи) — защищены токеном
app.use('/api', require('./routes/data'));
// Роуты руководителя — защищены токеном + проверка роли
app.use('/leader', require('./routes/leader'));

app.use('/admin', require('./routes/admin'));

// Тестовый корневой роут
app.get('/', (req, res) => {
  res.json({ message: 'Ozon Calc API работает!' });
});

// Тест подключения к БД
app.get('/test-db', async (req, res) => {
  try {
    const pool = require('./db');
    const rolesResult = await pool.query('SELECT id, name FROM roles ORDER BY id');
    const dbResult = await pool.query('SELECT current_database() as db, current_user as user');
    res.json({
      success: true,
      database: dbResult.rows[0].db,
      user: dbResult.rows[0].user,
      roles_count: rolesResult.rows.length,
      roles: rolesResult.rows,
    });
  } catch (err) {
    console.error('❌ Ошибка тестового запроса:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});