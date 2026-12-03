const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

// ============================================
// MIDDLEWARE: проверка токена
// ============================================
const requireAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.userRoleId = decoded.role_id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Невалидный токен' });
  }
};

// ============================================
// MIDDLEWARE: проверка роли
// ============================================
const requireRole = (...roleNames) => {
  return async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT r.name FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.id = $1`,
        [req.userId]
      );
      if (result.rows.length === 0) {
        return res.status(403).json({ error: 'Пользователь не найден' });
      }
      if (!roleNames.includes(result.rows[0].name)) {
        return res.status(403).json({ error: 'Недостаточно прав' });
      }
      req.userRoleName = result.rows[0].name;
      next();
    } catch (err) {
      console.error('❌ Ошибка проверки роли:', err.message);
      return res.status(500).json({ error: 'Ошибка сервера' });
    }
  };
};

// ============================================
// РЕГИСТРАЦИЯ
// ============================================
router.post('/register', async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Заполните все поля' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль минимум 6 символов' });
    }

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const role = await pool.query(
      "SELECT id FROM roles WHERE name = 'representative'"
    );

    console.log('=== ЗАПРОС РОЛЕЙ ===');
    console.log('База:', process.env.DB_NAME);
    console.log('Найдено ролей:', role.rows.length);

    if (!role.rows || role.rows.length === 0) {
      return res.status(500).json({
        error: 'Роль representative не найдена в БД ' + process.env.DB_NAME,
      });
    }

    const role_id = role.rows[0].id;

    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role_id`,
      [full_name.trim(), email.trim().toLowerCase(), password_hash, role_id]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      { id: user.id, role_id: user.role_id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ Пользователь зарегистрирован:', user.email);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role_id: user.role_id,
      },
    });
  } catch (err) {
    console.error('❌ Ошибка регистрации:', err.message);
    res.status(500).json({ error: 'Ошибка сервера: ' + err.message });
  }
});

// ============================================
// ВХОД
// ============================================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Введите email и пароль' });
    }

    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.password_hash, u.role_id, u.is_active,
              r.name as role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = $1`,
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ error: 'Аккаунт заблокирован' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign(
      { id: user.id, role_id: user.role_id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ Пользователь вошёл:', user.email);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name,
      },
    });
  } catch (err) {
    console.error('❌ Ошибка входа:', err.message);
    res.status(500).json({ error: 'Ошибка сервера: ' + err.message });
  }
});

// ============================================
// ТЕКУЩИЙ ПОЛЬЗОВАТЕЛЬ
// ============================================
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role_id,
              r.name as role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    console.error('❌ Ошибка /me:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============================================
// ЭКСПОРТ
// ============================================
module.exports = router;
module.exports.requireAuth = requireAuth;
module.exports.requireRole = requireRole;