const express = require('express');
const pool = require('../db');
const { requireAuth } = require('./auth');

const router = express.Router();

// Все роуты защищены авторизацией
router.use(requireAuth);

// Получить план на сегодня
router.get('/plans/today', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT date, assigned_phys, assigned_jur, called_count,
              ready_count, start_address
       FROM daily_plans
       WHERE user_id = $1 AND date = CURRENT_DATE`,
      [req.userId]
    );
    if (result.rows.length === 0) {
      return res.json({ success: true, plan: null });
    }
    const p = result.rows[0];
    res.json({
      success: true,
      plan: {
        date: p.date.toISOString().slice(0, 10),
        assignedPhys: p.assigned_phys,
        assignedJur: p.assigned_jur,
        calledCount: p.called_count,
        readyCount: p.ready_count,
        startAddress: p.start_address,
      },
    });
  } catch (err) {
    console.error('❌ /plans/today:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Сохранить план
router.post('/plans', async (req, res) => {
  try {
    const { date, assignedPhys, assignedJur, calledCount, readyCount, startAddress } = req.body;
    const result = await pool.query(
      `INSERT INTO daily_plans
         (user_id, date, assigned_phys, assigned_jur, called_count, ready_count, start_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, date) DO UPDATE SET
         assigned_phys = EXCLUDED.assigned_phys,
         assigned_jur = EXCLUDED.assigned_jur,
         called_count = EXCLUDED.called_count,
         ready_count = EXCLUDED.ready_count,
         start_address = EXCLUDED.start_address
       RETURNING id`,
      [req.userId, date, assignedPhys ?? 0, assignedJur ?? 0,
       calledCount ?? 0, readyCount ?? 0, startAddress ?? null]
    );
    console.log('✅ План сохранён для user', req.userId);
    res.json({ success: true, planId: result.rows[0].id });
  } catch (err) {
    console.error('❌ POST /plans:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Получить встречи за месяц
router.get('/meetings', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, activity_key, activity_name, client_category,
              meeting_id, address, total, date
       FROM meetings
       WHERE user_id = $1
         AND date >= date_trunc('month', CURRENT_DATE)
         AND date < date_trunc('month', CURRENT_DATE) + interval '1 month'
       ORDER BY date DESC`,
      [req.userId]
    );
    res.json({ success: true, records: result.rows });
  } catch (err) {
    console.error('❌ GET /meetings:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Создать встречу
router.post('/meetings', async (req, res) => {
  const client = await pool.connect();
  try {
    const { activityKey, activityName, clientCategory,
            date, total, details, address, meetingId } = req.body;

    await client.query('BEGIN');

    const planRes = await client.query(
      `SELECT id FROM daily_plans WHERE user_id = $1 AND date = CURRENT_DATE`,
      [req.userId]
    );
    const planId = planRes.rows[0]?.id ?? null;

    const result = await client.query(
        `INSERT INTO meetings
            (user_id, plan_id, activity_key, activity_name, client_category,
            meeting_id, address, total, date)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE)
        RETURNING id`,
        [req.userId, planId, activityKey, activityName, clientCategory,
        meetingId ?? null, address ?? null, total ?? 0]
        );
    const newId = result.rows[0].id;

    if (Array.isArray(details)) {
      for (const d of details) {
        await client.query(
          `INSERT INTO meeting_details (meeting_id, name, status, rate, amount)
           VALUES ($1, $2, $3, $4, $5)`,
          [newId, d.name, d.status, d.rate ?? 0, d.amount ?? 0]
        );
      }
    }

    await client.query('COMMIT');
    console.log('✅ Встреча сохранена:', activityName, total, '₽');
    res.json({ success: true, id: newId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ POST /meetings:', err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Удалить всё
router.delete('/meetings/all', async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM meeting_details
       WHERE meeting_id IN (SELECT id FROM meetings WHERE user_id = $1)`,
      [req.userId]
    );
    await pool.query('DELETE FROM meetings WHERE user_id = $1', [req.userId]);
    await pool.query('DELETE FROM daily_plans WHERE user_id = $1', [req.userId]);
    console.log('✅ Данные очищены для user', req.userId);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ DELETE /meetings/all:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// Импорт данных из localStorage (миграция)
// ============================================
router.post('/import', async (req, res) => {
  try {
    const { plan, records } = req.body;

    if (plan) {
      await pool.query(
        `INSERT INTO daily_plans (user_id, date, assigned_phys, assigned_jur,
                                  called_count, ready_count, start_address)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, date) DO UPDATE SET
           assigned_phys = EXCLUDED.assigned_phys,
           assigned_jur = EXCLUDED.assigned_jur,
           called_count = EXCLUDED.called_count,
           ready_count = EXCLUDED.ready_count,
           start_address = EXCLUDED.start_address`,
        [req.userId, plan.date, plan.assignedPhys ?? 0, plan.assignedJur ?? 0,
         plan.calledCount ?? 0, plan.readyCount ?? 0, plan.startAddress ?? null]
      );
    }

    if (Array.isArray(records) && records.length > 0) {
      for (const r of records) {
        // Для импорта используем дату из записи, а не CURRENT_DATE
        await pool.query(
          `INSERT INTO meetings (user_id, activity_key, activity_name,
                                 client_category, meeting_id, address, total, date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [req.userId, r.activityKey, r.activityName, r.clientCategory,
           r.meetingId ?? null, r.address ?? null, r.total ?? 0, r.date ?? new Date()]
        );
      }
    }

    console.log('✅ Данные импортированы для user', req.userId);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ POST /api/import:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;