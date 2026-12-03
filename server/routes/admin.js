const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const pool = require('../db');
const authRouter = require('./auth');
const requireAuth = authRouter.requireAuth;

const router = express.Router();

// Защита: только авторизованные
router.use(requireAuth);

// Защита: только админ (role_id = 1)
function requireAdmin(req, res, next) {
  if (req.userRoleId !== 1) {
    return res.status(403).json({ error: 'Доступ только для администратора' });
  }
  next();
}
router.use(requireAdmin);

// ============================================
// СПИСКИ
// ============================================

// Все пользователи
router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role_id, u.group_id, u.is_active,
              r.name as role_name, g.name as group_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN groups_table g ON u.group_id = g.id
       ORDER BY u.id`
    );
    res.json({ success: true, users: result.rows });
  } catch (err) {
    console.error('❌ GET /admin/users:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Все группы
router.get('/groups', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT g.id, g.name, g.leader_id, u.full_name as leader_name,
              (SELECT COUNT(*) FROM users WHERE group_id = g.id AND role_id = 3)::int as members_count
       FROM groups_table g
       LEFT JOIN users u ON g.leader_id = u.id
       ORDER BY g.id`
    );
    res.json({ success: true, groups: result.rows });
  } catch (err) {
    console.error('❌ GET /admin/groups:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// KPI и тарифы
router.get('/kpi', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kpi_settings ORDER BY id');
    res.json({ success: true, kpi: result.rows });
  } catch (err) {
    console.error('❌ GET /admin/kpi:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ПОЛЬЗОВАТЕЛИ: роль / блокировка / группа
// ============================================

// Сменить роль
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role_id } = req.body;
    if (![1, 2, 3].includes(Number(role_id))) {
      return res.status(400).json({ error: 'Некорректная роль' });
    }
    await pool.query('UPDATE users SET role_id = $1 WHERE id = $2', [role_id, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ PATCH /admin/users/:id/role:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Блокировать / разблокировать
router.patch('/users/:id/block', async (req, res) => {
  try {
    const { is_active } = req.body;
    await pool.query('UPDATE users SET is_active = $1 WHERE id = $2', [is_active, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ PATCH /admin/users/:id/block:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Назначить в группу
router.patch('/users/:id/group', async (req, res) => {
  try {
    const { group_id } = req.body;
    await pool.query('UPDATE users SET group_id = $1 WHERE id = $2', [group_id ?? null, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ PATCH /admin/users/:id/group:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ГРУППЫ
// ============================================

// Создать группу
router.post('/groups', async (req, res) => {
  try {
    const { name, leader_id } = req.body;
    if (!name) return res.status(400).json({ error: 'Укажите название группы' });
    const result = await pool.query(
      'INSERT INTO groups_table (name, leader_id) VALUES ($1, $2) RETURNING id',
      [name.trim(), leader_id ?? null]
    );
    res.json({ success: true, id: result.rows[0].id });
  } catch (err) {
    console.error('❌ POST /admin/groups:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Редактировать группу
router.patch('/groups/:id', async (req, res) => {
  try {
    const { name, leader_id } = req.body;
    await pool.query(
      'UPDATE groups_table SET name = COALESCE($1, name), leader_id = COALESCE($2, leader_id) WHERE id = $3',
      [name ?? null, leader_id ?? null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('❌ PATCH /admin/groups/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Удалить группу
router.delete('/groups/:id', async (req, res) => {
  try {
    await pool.query('UPDATE users SET group_id = NULL WHERE group_id = $1', [req.params.id]);
    await pool.query('DELETE FROM groups_table WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ DELETE /admin/groups/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// KPI: тарифы и цели
// ============================================

router.patch('/kpi/:id', async (req, res) => {
  try {
    const { base_rate, phys_target, jur_target, is_active } = req.body;
    await pool.query(
      `UPDATE kpi_settings SET
         base_rate = COALESCE($1, base_rate),
         phys_target = COALESCE($2, phys_target),
         jur_target = COALESCE($3, jur_target),
         is_active = COALESCE($4, is_active),
         updated_at = NOW()
       WHERE id = $5`,
      [base_rate ?? null, phys_target ?? null, jur_target ?? null, is_active ?? null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('❌ PATCH /admin/kpi/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// РЕГИСТРАЦИЯ ПОЛЬЗОВАТЕЛЯ (пароль показывается на экране)
// TODO: добавить отправку на email через nodemailer
// ============================================
router.post('/users/invite', async (req, res) => {
  try {
    const { email, full_name, role_id, group_id } = req.body;

    if (!email) return res.status(400).json({ error: 'Укажите email' });

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Такой email уже зарегистрирован' });
    }

    // Генерация криптостойкого пароля
    const raw = crypto.randomBytes(9).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
    const password = raw + 'A1!';

    const password_hash = await bcrypt.hash(password, 10);

    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role_id, group_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [full_name?.trim() || 'Новый пользователь', email.trim().toLowerCase(),
       password_hash, role_id ?? 3, group_id ?? null]
    );

    console.log('✅ Пользователь приглашён:', email);
    res.json({
      success: true,
      email: email.trim().toLowerCase(),
      password,
      note: 'Отправка на email будет подключена позже',
    });
  } catch (err) {
    console.error('❌ POST /admin/users/invite:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;