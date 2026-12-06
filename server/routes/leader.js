const express = require('express');
const pool = require('../db');
const authRouter = require('./auth');
const requireAuth = authRouter.requireAuth;

const router = express.Router();

router.use(requireAuth);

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

function calcPercent(fact, plan) {
  if (plan <= 0) return 0;
  return Math.min(Math.round((fact / plan) * 100), 100);
}

// ============================================
// ДАШБОРД РУКОВОДИТЕЛЯ
// ============================================
router.get('/dashboard', async (req, res) => {
  try {
    const leaderId = req.userId;

    const userRes = await pool.query(
      'SELECT group_id FROM users WHERE id = $1', [leaderId]
    );
    const groupId = userRes.rows[0]?.group_id;
    if (!groupId) return res.json({ success: true, team: [], summary: null });

    const teamRes = await pool.query(
      `SELECT id, full_name, base_salary
       FROM users
       WHERE group_id = $1 AND role_id = 3 AND is_active = TRUE
       ORDER BY full_name`,
      [groupId]
    );
    const team = teamRes.rows;
    if (team.length === 0) return res.json({ success: true, team: [], summary: null });

    const userIds = team.map(u => u.id);

    // ПЛАН: сумма назначенных встреч за месяц
    const planRes = await pool.query(
      `SELECT user_id, COALESCE(SUM(assigned_phys + assigned_jur), 0)::int as total_planned
       FROM daily_plans
       WHERE user_id = ANY($1)
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)
       GROUP BY user_id`,
      [userIds]
    );
    const planMap = {};
    planRes.rows.forEach(r => { planMap[r.user_id] = Number(r.total_planned); });

    // ФАКТ по CR: уникальные успешные встречи
    const factRes = await pool.query(
      `SELECT m.user_id, map.cr_code, COUNT(DISTINCT m.id)::int as fact_count
       FROM meetings m
       JOIN meeting_details md ON md.meeting_id = m.id
       JOIN sub_activity_rates sar
         ON sar.sub_key = md.name
         AND (sar.category = 'all' OR sar.category = m.client_category)
       JOIN activity_to_cr_map map
         ON map.sub_activity_key = sar.sub_key
         AND (map.category = 'all' OR map.category = sar.category)
       WHERE m.user_id = ANY($1)
         AND date_trunc('month', m.date) = date_trunc('month', CURRENT_DATE)
         AND md.status = 'agreed'
       GROUP BY m.user_id, map.cr_code`,
      [userIds]
    );
    const factMap = {};
    factRes.rows.forEach(r => {
      if (!factMap[r.user_id]) factMap[r.user_id] = {};
      factMap[r.user_id][r.cr_code] = Number(r.fact_count);
    });

    // Доход и количество проведённых встреч
    const revenueRes = await pool.query(
      `SELECT user_id,
              COALESCE(SUM(total), 0)::int as revenue,
              COUNT(*)::int as meetings_count
       FROM meetings
       WHERE user_id = ANY($1)
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)
       GROUP BY user_id`,
      [userIds]
    );
    const revenueMap = {};
    revenueRes.rows.forEach(r => {
      revenueMap[r.user_id] = { revenue: Number(r.revenue), meetings: Number(r.meetings_count) };
    });

    // Коэффициенты KPI
    const kpiCoeffRes = await pool.query(
      'SELECT cr_code, threshold, coefficient FROM kpi_coefficients WHERE is_active = TRUE'
    );
    const kpiCoeffMap = {};
    kpiCoeffRes.rows.forEach(r => {
      kpiCoeffMap[r.cr_code] = {
        threshold: Number(r.threshold),
        coefficient: Number(r.coefficient)
      };
    });

    const teamWithStats = team.map(user => {
      const userFact = factMap[user.id] || {};
      const plan = planMap[user.id] || 0;
      const baseSalary = Number(user.base_salary) || 0;
      const rev = revenueMap[user.id] || { revenue: 0, meetings: 0 };

      let totalKpiCoef = 1.0;
      const crDetails = [];

      Object.keys(kpiCoeffMap).forEach(crCode => {
        const fact = userFact[crCode] || 0;
        const { threshold, coefficient } = kpiCoeffMap[crCode];
        const percent = calcPercent(fact, plan);
        const coef = percent >= threshold ? 1.0 : coefficient;
        totalKpiCoef *= coef;

        crDetails.push({
          cr_code: crCode,
          fact,
          plan,
          percent,
          threshold,
          coefficient: coef,
          status: percent >= threshold ? 'green'
            : percent >= threshold - 10 ? 'yellow' : 'red'
        });
      });

      // ИСПРАВЛЕНО: оклад + (доход × коэф)
      const premium = baseSalary + Math.round(rev.revenue * totalKpiCoef);

      return {
        id: user.id,
        full_name: user.full_name,
        base_salary: baseSalary,
        meeting_revenue: rev.revenue,
        meetings_count: rev.meetings,
        total_planned: plan,
        kpi_percent: crDetails.length > 0
          ? Math.round(crDetails.reduce((s, c) => s + c.percent, 0) / crDetails.length)
          : 0,
        total_coef: Number(totalKpiCoef.toFixed(3)),
        premium,
        cr_details: crDetails
      };
    });

    const totalPremium = teamWithStats.reduce((s, u) => s + u.premium, 0);
    const totalRevenue = teamWithStats.reduce((s, u) => s + u.meeting_revenue, 0);
    const totalPlanned = teamWithStats.reduce((s, u) => s + u.total_planned, 0);
    const avgKpi = teamWithStats.length > 0
      ? Math.round(teamWithStats.reduce((s, u) => s + u.kpi_percent, 0) / teamWithStats.length)
      : 0;
    const daysLeft = new Date(
      new Date().getFullYear(), new Date().getMonth() + 1, 0
    ).getDate() - new Date().getDate();

    res.json({
      success: true,
      summary: {
        total_members: teamWithStats.length,
        avg_kpi_percent: avgKpi,
        total_premium: totalPremium,
        total_revenue: totalRevenue,
        total_planned: totalPlanned,
        days_left: daysLeft
      },
      team: teamWithStats
    });
  } catch (err) {
    console.error('GET /leader/dashboard:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ПРЕМИЯ РУКОВОДИТЕЛЯ
// ============================================
router.get('/my-premium', async (req, res) => {
  try {
    const leaderId = req.userId;

    const leaderRes = await pool.query(
      'SELECT base_salary, group_id FROM users WHERE id = $1', [leaderId]
    );
    const baseSalary = Number(leaderRes.rows[0]?.base_salary) || 0;
    const groupId = leaderRes.rows[0]?.group_id;

    if (!groupId) {
      return res.json({
        success: true, base_salary: baseSalary, total_coef: 1,
        group_revenue: 0, revenue_bonus: 0, premium: baseSalary,
        team_size: 0, details: [], total_planned: 0
      });
    }

    const teamRes = await pool.query(
      'SELECT id FROM users WHERE group_id = $1 AND role_id = 3 AND is_active = TRUE',
      [groupId]
    );
    const userIds = teamRes.rows.map(u => u.id);
    const teamSize = userIds.length;

    if (teamSize === 0) {
      return res.json({
        success: true, base_salary: baseSalary, total_coef: 1,
        group_revenue: 0, revenue_bonus: 0, premium: baseSalary,
        team_size: 0, details: [], total_planned: 0
      });
    }

    // Групповой план
    const groupPlanRes = await pool.query(
      `SELECT COALESCE(SUM(assigned_phys + assigned_jur), 0)::int as total_planned
       FROM daily_plans
       WHERE user_id = ANY($1)
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)`,
      [userIds]
    );
    const totalPlanned = Number(groupPlanRes.rows[0]?.total_planned) || 0;

    // Групповой факт по CR
    const factRes = await pool.query(
      `SELECT map.cr_code, COUNT(DISTINCT m.id)::int as fact_count
       FROM meetings m
       JOIN meeting_details md ON md.meeting_id = m.id
       JOIN sub_activity_rates sar
         ON sar.sub_key = md.name
         AND (sar.category = 'all' OR sar.category = m.client_category)
       JOIN activity_to_cr_map map
         ON map.sub_activity_key = sar.sub_key
         AND (map.category = 'all' OR map.category = sar.category)
       WHERE m.user_id = ANY($1)
         AND date_trunc('month', m.date) = date_trunc('month', CURRENT_DATE)
         AND md.status = 'agreed'
       GROUP BY map.cr_code`,
      [userIds]
    );
    const factMap = {};
    factRes.rows.forEach(r => { factMap[r.cr_code] = Number(r.fact_count); });

    const leaderCoeffRes = await pool.query(
      'SELECT cr_code, cr_name, min_threshold, coefficient FROM leader_kpi_thresholds WHERE is_active = TRUE'
    );

    let totalCoef = 1.0;
    const details = [];

    leaderCoeffRes.rows.forEach(row => {
      const fact = factMap[row.cr_code] || 0;
      const percent = calcPercent(fact, totalPlanned);
      const coef = percent >= Number(row.min_threshold) ? 1.0 : Number(row.coefficient);
      totalCoef *= coef;

      details.push({
        cr_code: row.cr_code,
        cr_name: row.cr_name,
        fact,
        plan: totalPlanned,
        percent,
        threshold: Number(row.min_threshold),
        coefficient: coef,
        status: percent >= Number(row.min_threshold) ? 'green'
          : percent >= Number(row.min_threshold) - 10 ? 'yellow' : 'red',
      });
    });

    const revenueRes = await pool.query(
      `SELECT COALESCE(SUM(total), 0)::int as total_revenue
       FROM meetings
       WHERE user_id = ANY($1)
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)`,
      [userIds]
    );
    const groupRevenue = Number(revenueRes.rows[0]?.total_revenue) || 0;
    const revenueBonus = Math.round(groupRevenue * 0.05);

    // ИСПРАВЛЕНО: оклад + (бонус × коэф)
    const leaderPremium = baseSalary + Math.round(revenueBonus * totalCoef);

    res.json({
      success: true,
      base_salary: baseSalary,
      total_coef: Number(totalCoef.toFixed(3)),
      group_revenue: groupRevenue,
      revenue_bonus: revenueBonus,
      premium: leaderPremium,
      team_size: teamSize,
      total_planned: totalPlanned,
      details,
    });
  } catch (err) {
    console.error('GET /leader/my-premium:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ОТЧЁТ ПО ПРЕДСТАВИТЕЛЮ
// ============================================
router.get('/rep/:id', async (req, res) => {
  try {
    const repId = Number(req.params.id);
    const leaderId = req.userId;

    const leaderRes = await pool.query('SELECT group_id FROM users WHERE id = $1', [leaderId]);
    const repRes = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.base_salary, u.group_id,
              g.name as group_name
       FROM users u
       LEFT JOIN groups_table g ON u.group_id = g.id
       WHERE u.id = $1 AND u.role_id = 3`,
      [repId]
    );

    if (repRes.rows.length === 0) {
      return res.status(404).json({ error: 'Представитель не найден' });
    }
    const rep = repRes.rows[0];
    if (rep.group_id !== leaderRes.rows[0]?.group_id) {
      return res.status(403).json({ error: 'Нет доступа' });
    }

    const summaryRes = await pool.query(
      `SELECT
         COUNT(*)::int as meetings_count,
         COALESCE(SUM(total), 0)::int as total_revenue,
         COALESCE(AVG(total), 0)::numeric(10,2) as avg_check
       FROM meetings
       WHERE user_id = $1
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)`,
      [repId]
    );

    const planRes = await pool.query(
      `SELECT COALESCE(SUM(assigned_phys + assigned_jur), 0)::int as total_planned
       FROM daily_plans
       WHERE user_id = $1
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)`,
      [repId]
    );
    const totalPlanned = Number(planRes.rows[0]?.total_planned) || 0;

    const factRes = await pool.query(
      `SELECT map.cr_code, COUNT(DISTINCT m.id)::int as fact_count
       FROM meetings m
       JOIN meeting_details md ON md.meeting_id = m.id
       JOIN sub_activity_rates sar
         ON sar.sub_key = md.name
         AND (sar.category = 'all' OR sar.category = m.client_category)
       JOIN activity_to_cr_map map
         ON map.sub_activity_key = sar.sub_key
         AND (map.category = 'all' OR map.category = sar.category)
       WHERE m.user_id = $1
         AND date_trunc('month', m.date) = date_trunc('month', CURRENT_DATE)
         AND md.status = 'agreed'
       GROUP BY map.cr_code`,
      [repId]
    );
    const factMap = {};
    factRes.rows.forEach(r => { factMap[r.cr_code] = Number(r.fact_count); });

    const kpiCoeffRes = await pool.query(
      'SELECT cr_code, threshold, coefficient FROM kpi_coefficients WHERE is_active = TRUE'
    );
    const kpiCoeffMap = {};
    kpiCoeffRes.rows.forEach(r => {
      kpiCoeffMap[r.cr_code] = { threshold: Number(r.threshold), coefficient: Number(r.coefficient) };
    });

    let totalKpiCoef = 1.0;
    const crDetails = [];
    Object.keys(kpiCoeffMap).forEach(crCode => {
      const fact = factMap[crCode] || 0;
      const { threshold, coefficient } = kpiCoeffMap[crCode];
      const percent = calcPercent(fact, totalPlanned);
      const coef = percent >= threshold ? 1.0 : coefficient;
      totalKpiCoef *= coef;
      crDetails.push({
        cr_code: crCode, fact, plan: totalPlanned, percent, threshold,
        coefficient: coef,
        status: percent >= threshold ? 'green' : percent >= threshold - 10 ? 'yellow' : 'red',
      });
    });

    const meetingsRes = await pool.query(
      `SELECT id, activity_key, activity_name, client_category, total, date
       FROM meetings
       WHERE user_id = $1
         AND date_trunc('month', date) = date_trunc('month', CURRENT_DATE)
       ORDER BY date DESC`,
      [repId]
    );

    const meetingIds = meetingsRes.rows.map(m => m.id);
    let meetingDetailsMap = {};
    if (meetingIds.length > 0) {
      const detailsRes = await pool.query(
        `SELECT meeting_id, name, status, rate, amount
         FROM meeting_details
         WHERE meeting_id = ANY($1)`,
        [meetingIds]
      );
      meetingIds.forEach(id => { meetingDetailsMap[id] = []; });
      detailsRes.rows.forEach(d => {
        if (meetingDetailsMap[d.meeting_id]) {
          meetingDetailsMap[d.meeting_id].push({
            name: d.name,
            status: d.status,
            rate: Number(d.rate),
            amount: Number(d.amount),
          });
        }
      });
    }

    const meetingsWithDetails = meetingsRes.rows.map(m => ({
      ...m,
      details: meetingDetailsMap[m.id] || [],
    }));

    const baseSalary = Number(rep.base_salary) || 0;
    const meetingRevenue = summaryRes.rows[0].total_revenue;

    // ИСПРАВЛЕНО: оклад + (доход × коэф)
    const premium = baseSalary + Math.round(meetingRevenue * totalKpiCoef);

    res.json({
      success: true,
      rep: {
        id: rep.id,
        full_name: rep.full_name,
        email: rep.email,
        base_salary: baseSalary,
        group_name: rep.group_name,
      },
      summary: {
        ...summaryRes.rows[0],
        total_planned: totalPlanned,
      },
      cr_details: crDetails,
      meetings: meetingsWithDetails,
      kpi_percent: crDetails.length > 0
        ? Math.round(crDetails.reduce((s, c) => s + c.percent, 0) / crDetails.length)
        : 0,
      total_coef: Number(totalKpiCoef.toFixed(3)),
      premium,
    });
  } catch (err) {
    console.error('GET /leader/rep/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ПОЛУЧИТЬ СПИСОК ПРЕДСТАВИТЕЛЕЙ ГРУППЫ
// ============================================
router.get('/team', async (req, res) => {
  try {
    const groupRes = await pool.query(
      'SELECT group_id FROM users WHERE id = $1', [req.userId]
    );
    const groupId = groupRes.rows[0]?.group_id;
    if (!groupId) return res.json({ success: true, members: [] });

    const membersRes = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role_id, u.group_id, r.name as role_name
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE u.group_id = $1 AND u.role_id = 3 ORDER BY u.full_name`,
      [groupId]
    );
    res.json({ success: true, members: membersRes.rows });
  } catch (err) {
    console.error('GET /leader/team:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// СТАТИСТИКА ПО ГРУППЕ ЗА СЕГОДНЯ
// ============================================
router.get('/stats/today', async (req, res) => {
  try {
    const groupRes = await pool.query(
      'SELECT group_id FROM users WHERE id = $1', [req.userId]
    );
    const groupId = groupRes.rows[0]?.group_id;
    if (!groupId) return res.json({ success: true, stats: null });

    const statsRes = await pool.query(
      `SELECT COUNT(m.id) as total_meetings,
              COALESCE(SUM(m.total), 0) as total_revenue,
              COUNT(DISTINCT m.user_id) as active_members
       FROM meetings m JOIN users u ON m.user_id = u.id
       WHERE u.group_id = $1 AND m.date = CURRENT_DATE`,
      [groupId]
    );

    const membersRes = await pool.query(
      `SELECT u.id, u.full_name, COUNT(m.id) as meetings_count,
              COALESCE(SUM(m.total), 0) as revenue
       FROM users u LEFT JOIN meetings m ON u.id = m.user_id AND m.date = CURRENT_DATE
       WHERE u.group_id = $1 AND u.role_id = 3
       GROUP BY u.id, u.full_name ORDER BY revenue DESC`,
      [groupId]
    );

    res.json({ success: true, stats: statsRes.rows[0], members: membersRes.rows });
  } catch (err) {
    console.error('GET /leader/stats/today:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ДЕТАЛИЗАЦИЯ ПО ПРЕДСТАВИТЕЛЮ (за сегодня)
// ============================================
router.get('/member/:id', async (req, res) => {
  try {
    const memberId = req.params.id;
    const memberRes = await pool.query(
      `SELECT u.id, u.full_name, u.email, r.name as role_name
       FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1`,
      [memberId]
    );
    if (memberRes.rows.length === 0) {
      return res.status(404).json({ error: 'Представитель не найден' });
    }

    const meetingsRes = await pool.query(
      `SELECT id, activity_key, activity_name, client_category,
              meeting_id, address, total, date
       FROM meetings WHERE user_id = $1 AND date = CURRENT_DATE ORDER BY date DESC`,
      [memberId]
    );

    const planRes = await pool.query(
      `SELECT assigned_phys, assigned_jur, called_count, ready_count, start_address
       FROM daily_plans WHERE user_id = $1 AND date = CURRENT_DATE`,
      [memberId]
    );

    res.json({
      success: true,
      member: memberRes.rows[0],
      meetings: meetingsRes.rows,
      plan: planRes.rows[0] || null,
    });
  } catch (err) {
    console.error('GET /leader/member/:id:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;