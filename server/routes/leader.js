const express = require('express');
const pool = require('../db');
const authRouter = require('./auth');
const requireAuth = authRouter.requireAuth;

const router = express.Router();

// Все роуты защищены авторизацией
router.use(requireAuth);

// Проверка: пользователь должен быть руководителем
async function requireLeader(req, res, next) {
  try {
    if (req.userRoleId !== 2) {
      return res.status(403).json({ error: 'Доступ только для руководителя группы' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Невалидный токен' });
  }
}

router.use(requireLeader);

// ============================================
// ПОЛУЧИТЬ СПИСОК ПРЕДСТАВИТЕЛЕЙ ГРУППЫ
// ============================================
router.get('/team', async (req, res) => {
  try {
    // Получаем группу руководителя
    const groupRes = await pool.query(
      'SELECT group_id FROM users WHERE id = $1',
      [req.userId]
    );
    const groupId = groupRes.rows[0]?.group_id;

    if (!groupId) {
      return res.json({ success: true, members: [] });
    }

    // Получаем всех представителей группы
    const membersRes = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role_id, u.group_id,
              r.name as role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.group_id = $1 AND u.role_id = 3
       ORDER BY u.full_name`,
      [groupId]
    );

    res.json({ success: true, members: membersRes.rows });
  } catch (err) {
    console.error('❌ GET /leader/team:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// СТАТИСТИКА ПО ГРУППЕ ЗА СЕГОДНЯ
// ============================================
router.get('/stats/today', async (req, res) => {
  try {
    const groupRes = await pool.query(
      'SELECT group_id FROM users WHERE id = $1',
      [req.userId]
    );
    const groupId = groupRes.rows[0]?.group_id;

    if (!groupId) {
      return res.json({ success: true, stats: null });
    }

    // Сводка по группе за сегодня
    const statsRes = await pool.query(
      `SELECT 
         COUNT(m.id) as total_meetings,
         COALESCE(SUM(m.total), 0) as total_revenue,
         COUNT(DISTINCT m.user_id) as active_members
       FROM meetings m
       JOIN users u ON m.user_id = u.id
       WHERE u.group_id = $1 AND m.date = CURRENT_DATE`,
      [groupId]
    );

    // Детализация по каждому представителю
    const membersRes = await pool.query(
      `SELECT 
         u.id, u.full_name,
         COUNT(m.id) as meetings_count,
         COALESCE(SUM(m.total), 0) as revenue
       FROM users u
       LEFT JOIN meetings m ON u.id = m.user_id AND m.date = CURRENT_DATE
       WHERE u.group_id = $1 AND u.role_id = 3
       GROUP BY u.id, u.full_name
       ORDER BY revenue DESC`,
      [groupId]
    );

    res.json({
      success: true,
      stats: statsRes.rows[0],
      members: membersRes.rows,
    });
  } catch (err) {
    console.error('❌ GET /leader/stats/today:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ДЕТАЛИЗАЦИЯ ПО ПРЕДСТАВИТЕЛЮ
// ============================================
router.get('/member/:id', async (req, res) => {
  try {
    const memberId = req.params.id;

    // Информация о представителе
    const memberRes = await pool.query(
      `SELECT u.id, u.full_name, u.email, r.name as role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [memberId]
    );

    if (memberRes.rows.length === 0) {
      return res.status(404).json({ error: 'Представитель не найден' });
    }

    // Его встречи за сегодня
    const meetingsRes = await pool.query(
      `SELECT id, activity_key, activity_name, client_category,
              meeting_id, address, total, date
       FROM meetings
       WHERE user_id = $1 AND date = CURRENT_DATE
       ORDER BY date DESC`,
      [memberId]
    );

    // Его план на сегодня
    const planRes = await pool.query(
      `SELECT assigned_phys, assigned_jur, called_count, ready_count, start_address
       FROM daily_plans
       WHERE user_id = $1 AND date = CURRENT_DATE`,
      [memberId]
    );

    res.json({
      success: true,
      member: memberRes.rows[0],
      meetings: meetingsRes.rows,
      plan: planRes.rows[0] || null,
    });
  } catch (err) {
    console.error('❌ GET /leader/member/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;