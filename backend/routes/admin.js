import express from 'express';
import { DateTime } from 'luxon';
import { ensureAccomplishmentEntry } from '../accomplishments.js';
import pool from '../db.js';
import {
  getAttendanceStatus,
  isValidAttendanceActivity,
  parseTimeToMinutes,
} from '../attendanceRules.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAdmin);

const formatPhtTime = (value) => {
  if (!value) return null;
  const dt =
    value instanceof Date
      ? DateTime.fromJSDate(value)
      : DateTime.fromSQL(String(value), { zone: 'Asia/Manila' });
  return dt.setZone('Asia/Manila').toFormat('hh:mm a');
};

async function logActivity(conn, { admin, action, targetType, targetId, summary, details }) {
  const nowPht = DateTime.now().setZone('Asia/Manila').toFormat('yyyy-MM-dd HH:mm:ss');
  await conn.query(
    `INSERT INTO activity_logs (admin_id, admin_label, action, target_type, target_id, change_summary, change_details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [admin?.id || null, admin?.role || 'SK Secretary', action, targetType, targetId || null, summary, details || null, nowPht]
  );
}

// 1. OVERVIEW DASHBOARD
router.get('/overview', async (req, res) => {
  const nowPht = DateTime.now().setZone('Asia/Manila');
  const date = req.query.date || nowPht.toISODate();
  const reportMonth = req.query.month || nowPht.minus({ months: 1 }).toFormat('yyyy-MM');

  try {
    const [[{ totalActive }]] = await pool.query(
      `SELECT COUNT(*) AS totalActive FROM personnel WHERE status = 'Active'`
    );

    const [todayRows] = await pool.query(
      `SELECT p.id, p.full_name, p.position, ar.time_in, ar.time_out,
              COALESCE(ar.activity, 'Regular Duty') AS activity,
              COALESCE(ar.status, 'Absent') AS status
       FROM personnel p
       LEFT JOIN attendance_records ar
         ON ar.personnel_id = p.id AND ar.attendance_date = ?
       WHERE p.status = 'Active'
       ORDER BY ar.time_in IS NULL, ar.time_in ASC, p.full_name ASC`,
      [date]
    );

    const regularDutyRows = todayRows.filter((r) => r.activity === 'Regular Duty');
    const onTime = regularDutyRows.filter((r) => r.status === 'On time').length;
    const late = regularDutyRows.filter((r) => r.status === 'Late').length;
    const absent = todayRows.filter((r) => !r.time_in).length;
    const otherActivity = todayRows.filter(
      (r) => r.activity !== 'Regular Duty' && r.time_in
    ).length;

    // 5-day attendance trend
    const [trendRows] = await pool.query(
      `SELECT DATE_FORMAT(attendance_date, '%Y-%m-%d') AS day,
              SUM(activity = 'Regular Duty' AND status = 'On time') AS onTime,
              SUM(activity = 'Regular Duty' AND status = 'Late') AS late
       FROM attendance_records
       WHERE attendance_date <= ?
       GROUP BY attendance_date
       ORDER BY attendance_date DESC
       LIMIT 5`,
      [date]
    );

    // Monthly reporting summary
    const [reportSummary] = await pool.query(
      `SELECT p.id,
              MAX(CASE WHEN a.report_status = 'Ready' THEN 1 ELSE 0 END) AS isReady
       FROM personnel p
       LEFT JOIN accomplishments a
         ON a.personnel_id = p.id AND a.report_month = ?
       WHERE p.status = 'Active'
       GROUP BY p.id`,
      [reportMonth]
    );

    const reportsReady = reportSummary.filter((r) => r.isReady === 1).length;

    res.json({
      date,
      reportMonth,
      kpis: { totalActive, onTime, late, absent, otherActivity, reportsReady },
      trend: trendRows.reverse(),
      recentAttendance: todayRows
        .filter((r) => r.time_in)
        .slice(0, 6)
        .map((r) => ({
          id: r.id,
          fullName: r.full_name,
          position: r.position,
          activity: r.activity,
          timeIn: formatPhtTime(r.time_in),
          timeOut: formatPhtTime(r.time_out),
          status: r.status,
        })),
    });
  } catch (err) {
    console.error('Overview error:', err);
    res.status(500).json({ message: 'Failed to load overview.' });
  }
});

// 2. DAILY ATTENDANCE REGISTER
router.get('/attendance', async (req, res) => {
  const date = req.query.date || DateTime.now().setZone('Asia/Manila').toISODate();
  const search = (req.query.search || '').trim();
  const statusFilter = req.query.status || 'ALL';
  const month = req.query.month;

  if (req.query.scope === 'month') {
    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({ message: 'A valid month in YYYY-MM format is required.' });
    }

    const monthStart = DateTime.fromFormat(month, 'yyyy-MM', { zone: 'Asia/Manila' });
    const nextMonthStart = monthStart.plus({ months: 1 });

    try {
      const [rows] = await pool.query(
        `SELECT p.id AS personnel_id, p.full_name, p.position,
                ar.id AS record_id,
                DATE_FORMAT(ar.attendance_date, '%Y-%m-%d') AS attendance_date,
                ar.time_in, ar.time_out,
                ar.status, ar.source, ar.activity
         FROM attendance_records ar
         JOIN personnel p ON p.id = ar.personnel_id
         WHERE p.status = 'Active'
           AND ar.attendance_date >= ?
           AND ar.attendance_date < ?
           AND (? = '' OR p.full_name LIKE CONCAT('%', ?, '%'))
           AND (? = 'ALL' OR ar.status = ?)
         ORDER BY ar.attendance_date ASC, p.full_name ASC`,
        [
          monthStart.toISODate(),
          nextMonthStart.toISODate(),
          search,
          search,
          statusFilter,
          statusFilter,
        ]
      );

      res.json({
        month,
        records: rows.map((r) => ({
          recordId: r.record_id,
          personnelId: r.personnel_id,
          fullName: r.full_name,
          position: r.position,
          date: String(r.attendance_date).slice(0, 10),
          timeIn: formatPhtTime(r.time_in),
          timeOut: formatPhtTime(r.time_out),
          rawTimeIn: r.time_in
            ? DateTime.fromJSDate(new Date(r.time_in)).setZone('Asia/Manila').toFormat('HH:mm')
            : '',
          rawTimeOut: r.time_out
            ? DateTime.fromJSDate(new Date(r.time_out)).setZone('Asia/Manila').toFormat('HH:mm')
            : '',
          status: r.status,
          activity: r.activity || 'Regular Duty',
          source: r.source || null,
        })),
      });
    } catch (err) {
      console.error('Monthly attendance error:', err);
      return res.status(500).json({ message: 'Failed to load monthly attendance records.' });
    }
    return;
  }

  try {
    const [rows] = await pool.query(
      `SELECT p.id AS personnel_id, p.full_name, p.position,
              ar.id AS record_id, ar.time_in, ar.time_out,
              COALESCE(ar.status, 'Absent') AS status,
              ar.activity,
              ar.source
       FROM personnel p
       LEFT JOIN attendance_records ar
         ON ar.personnel_id = p.id AND ar.attendance_date = ?
       WHERE p.status = 'Active'
         AND (? = '' OR p.full_name LIKE CONCAT('%', ?, '%'))
       ORDER BY p.full_name ASC`,
      [date, search, search]
    );

    const formatted = rows
      .map((r) => ({
        recordId: r.record_id,
        personnelId: r.personnel_id,
        fullName: r.full_name,
        position: r.position,
        date,
        timeIn: formatPhtTime(r.time_in),
        timeOut: formatPhtTime(r.time_out),
        rawTimeIn: r.time_in ? DateTime.fromJSDate(new Date(r.time_in)).setZone('Asia/Manila').toFormat('HH:mm') : '',
        rawTimeOut: r.time_out ? DateTime.fromJSDate(new Date(r.time_out)).setZone('Asia/Manila').toFormat('HH:mm') : '',
        status: r.status,
        activity: r.activity,
        source: r.source || null,
      }))
      .filter((r) => statusFilter === 'ALL' || r.status === statusFilter);

    res.json({ date, records: formatted });
  } catch (err) {
    console.error('Attendance list error:', err);
    res.status(500).json({ message: 'Failed to load attendance records.' });
  }
});

// ADD OR EDIT ATTENDANCE (WITH MANDATORY REASON + ACTIVITY LOG)
router.post('/attendance/upsert', async (req, res) => {
  const { personnelId, attendanceDate, timeIn, timeOut, reason, remarks } = req.body;
  const requestedActivity = req.body.activity;

  if (!personnelId || !attendanceDate || !reason?.trim()) {
    return res.status(400).json({ message: 'Personnel, date, and reason for change are required.' });
  }
  if (requestedActivity !== undefined && !isValidAttendanceActivity(requestedActivity)) {
    return res.status(400).json({ message: 'Choose a valid attendance activity.' });
  }
  const timeInMinutes = parseTimeToMinutes(timeIn);
  if (timeIn && timeInMinutes === null) {
    return res.status(400).json({ message: 'Time in must be a valid 24-hour time.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[person]] = await conn.query('SELECT full_name FROM personnel WHERE id = ?', [personnelId]);
    const [existingRows] = await conn.query(
      'SELECT * FROM attendance_records WHERE personnel_id = ? AND attendance_date = ? LIMIT 1',
      [personnelId, attendanceDate]
    );
    const activity =
      requestedActivity || existingRows[0]?.activity || 'Regular Duty';

    const sqlTimeIn = timeIn ? `${attendanceDate} ${timeIn}:00` : null;
    const sqlTimeOut = timeOut ? `${attendanceDate} ${timeOut}:00` : null;
    const status = getAttendanceStatus(activity, timeInMinutes);

    let recordId;
    let changeSummary = `${person.full_name} · ${attendanceDate}`;

    if (existingRows.length > 0) {
      const prev = existingRows[0];
      recordId = prev.id;
      await conn.query(
        `UPDATE attendance_records
         SET time_in = ?, time_out = ?, status = ?, source = 'Manual entry', activity = ?
         WHERE id = ?`,
        [sqlTimeIn, sqlTimeOut, status, activity, recordId]
      );
      const oldOut = formatPhtTime(prev.time_out) || '—';
      const newOut = formatPhtTime(sqlTimeOut) || '—';
      changeSummary = `${person.full_name} · time out ${oldOut} -> ${newOut}`;
    } else {
      const [ins] = await conn.query(
        `INSERT INTO attendance_records (personnel_id, attendance_date, time_in, time_out, status, source, activity)
         VALUES (?, ?, ?, ?, ?, 'Manual entry', ?)`,
        [personnelId, attendanceDate, sqlTimeIn, sqlTimeOut, status, activity]
      );
      recordId = ins.insertId;
      changeSummary = `${person.full_name} · added manual record (${attendanceDate})`;
    }

    if (sqlTimeIn) {
      await ensureAccomplishmentEntry(conn, personnelId, attendanceDate, activity);
    }

    await logActivity(conn, {
      admin: req.admin,
      action: existingRows.length > 0 ? 'Updated attendance' : 'Added attendance',
      targetType: 'attendance',
      targetId: recordId,
      summary: changeSummary,
      details: `Activity: ${activity}. Reason: ${reason.trim()}${remarks ? ` (${remarks.trim()})` : ''}`,
    });

    await conn.commit();
    res.json({ ok: true, activity, status });
  } catch (err) {
    await conn.rollback();
    console.error('Upsert attendance error:', err);
    res.status(500).json({ message: 'Failed to save attendance record.' });
  } finally {
    conn.release();
  }
});

// 3. PERSONNEL & NFC CARDS
router.get('/personnel', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.full_name, p.position, p.status AS personnel_status,
              c.id AS card_id, c.card_uid, c.last4, c.status AS card_status, c.assigned_at
       FROM personnel p
       LEFT JOIN nfc_cards c
         ON c.personnel_id = p.id
       WHERE p.status = 'Active'
       ORDER BY p.full_name ASC, c.id DESC`
    );

    const cardStatusPriority = {
      Active: 0,
      Deactivated: 1,
      Replaced: 2,
    };
    const personnelById = new Map();

    for (const row of rows) {
      if (!personnelById.has(row.id)) {
        personnelById.set(row.id, {
          id: row.id,
          fullName: row.full_name,
          position: row.position,
          cardId: null,
          cardUid: null,
          last4: null,
          cardStatus: null,
          assignedAt: null,
        });
      }

      if (!row.card_id) continue;

      const personnel = personnelById.get(row.id);
      const currentPriority = cardStatusPriority[personnel.cardStatus] ?? 3;
      const nextPriority = cardStatusPriority[row.card_status] ?? 3;
      if (
        personnel.cardId === null ||
        nextPriority < currentPriority ||
        (nextPriority === currentPriority && row.card_id > personnel.cardId)
      ) {
        personnel.cardId = row.card_id;
        personnel.cardUid = row.card_uid;
        personnel.last4 = row.last4;
        personnel.cardStatus = row.card_status;
        personnel.assignedAt = row.assigned_at;
      }
    }

    res.json({
      personnel: [...personnelById.values()].map((person) => ({
        ...person,
        cardStatus: person.cardStatus || 'Unassigned',
      })),
    });
  } catch (err) {
    console.error('Personnel error:', err);
    res.status(500).json({ message: 'Failed to load personnel directory.' });
  }
});

router.post('/personnel', async (req, res) => {
  const { fullName, position, cardUid } = req.body;
  if (!fullName?.trim() || !position?.trim()) {
    return res.status(400).json({ message: 'Full name and position are required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [ins] = await conn.query(
      'INSERT INTO personnel (full_name, position, status) VALUES (?, ?, "Active")',
      [fullName.trim(), position.trim()]
    );
    const personnelId = ins.insertId;

    if (cardUid?.trim()) {
      const uid = cardUid.trim().toUpperCase();
      await conn.query(
        'INSERT INTO nfc_cards (personnel_id, card_uid, last4, status) VALUES (?, ?, ?, "Active")',
        [personnelId, uid, uid.slice(-4)]
      );
      await logActivity(conn, {
        admin: req.admin,
        action: 'Assigned NFC card',
        targetType: 'nfc_card',
        targetId: personnelId,
        summary: `${fullName.trim()} · card ending ${uid.slice(-4)}`,
        details: 'Registered new personnel and NFC card.',
      });
    }

    await conn.commit();
    res.json({ ok: true, id: personnelId });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That NFC card UID is already registered.' });
    }
    res.status(500).json({ message: 'Failed to register personnel.' });
  } finally {
    conn.release();
  }
});

// ASSIGN OR REPLACE NFC CARD
router.post('/personnel/:id/card', async (req, res) => {
  const personnelId = Number(req.params.id);
  const { cardUid } = req.body;
  if (!cardUid?.trim()) {
    return res.status(400).json({ message: 'New NFC card UID is required.' });
  }

  const uid = cardUid.trim().toUpperCase();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[person]] = await conn.query('SELECT full_name FROM personnel WHERE id = ?', [personnelId]);
    if (!person) {
      await conn.rollback();
      return res.status(404).json({ message: 'Personnel not found.' });
    }

    await conn.query(
      `UPDATE nfc_cards SET status = 'Replaced', deactivated_at = NOW()
       WHERE personnel_id = ? AND status = 'Active'`,
      [personnelId]
    );

    const [ins] = await conn.query(
      'INSERT INTO nfc_cards (personnel_id, card_uid, last4, status) VALUES (?, ?, ?, "Active")',
      [personnelId, uid, uid.slice(-4)]
    );

    await logActivity(conn, {
      admin: req.admin,
      action: 'Assigned NFC card',
      targetType: 'nfc_card',
      targetId: ins.insertId,
      summary: `${person.full_name} · card ending ${uid.slice(-4)}`,
      details: 'Registered a replacement card.',
    });

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That NFC card UID is already in use.' });
    }
    res.status(500).json({ message: 'Failed to assign NFC card.' });
  } finally {
    conn.release();
  }
});

// DEACTIVATE NFC CARD
router.post('/cards/:cardId/deactivate', async (req, res) => {
  const cardId = Number(req.params.cardId);
  const reason = (req.body.reason || 'Card deactivated by administrator.').trim();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[card]] = await conn.query(
      `SELECT c.id, c.last4, p.full_name
       FROM nfc_cards c JOIN personnel p ON p.id = c.personnel_id
       WHERE c.id = ?`,
      [cardId]
    );
    if (!card) {
      await conn.rollback();
      return res.status(404).json({ message: 'Card not found.' });
    }

    await conn.query(
      `UPDATE nfc_cards SET status = 'Deactivated', deactivated_at = NOW() WHERE id = ?`,
      [cardId]
    );

    await logActivity(conn, {
      admin: req.admin,
      action: 'Deactivated NFC card',
      targetType: 'nfc_card',
      targetId: cardId,
      summary: `${card.full_name} · card ending ${card.last4}`,
      details: `Reason: ${reason}`,
    });

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Failed to deactivate card.' });
  } finally {
    conn.release();
  }
});

// 4. MONTHLY ACCOMPLISHMENT REPORTS
router.get('/reports/entries', async (req, res) => {
  const { month } = req.query;
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ message: 'A valid month in YYYY-MM format is required.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, personnel_id, DATE_FORMAT(entry_date, '%Y-%m-%d') AS entry_date,
              report_month, description, report_status
       FROM accomplishments
       WHERE report_month = ?
       ORDER BY personnel_id ASC, entry_date ASC, id ASC`,
      [month]
    );

    res.json({
      month,
      entries: rows.map((row) => ({
        id: row.id,
        personnelId: row.personnel_id,
        entryDate: String(row.entry_date).slice(0, 10),
        reportMonth: row.report_month,
        description: row.description,
        reportStatus: row.report_status || 'Draft',
      })),
    });
  } catch (err) {
    console.error('Accomplishment entries error:', err);
    res.status(500).json({ message: 'Failed to load accomplishment entries.' });
  }
});

router.put('/reports/entries', async (req, res) => {
  const { month, entries, deletedIds = [] } = req.body;
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ message: 'A valid month in YYYY-MM format is required.' });
  }
  if (!Number.isInteger(Number(req.body.personnelId)) || Number(req.body.personnelId) <= 0) {
    return res.status(400).json({ message: 'A valid personnel ID is required.' });
  }
  if (
    !Array.isArray(entries) ||
    entries.length > 500 ||
    !Array.isArray(deletedIds) ||
    deletedIds.length > 500 ||
    (entries.length === 0 && deletedIds.length === 0)
  ) {
    return res.status(400).json({ message: 'Provide accomplishment entries or entries to remove.' });
  }

  if (deletedIds.some((id) => !Number.isInteger(Number(id)) || Number(id) <= 0)) {
    return res.status(400).json({ message: 'An accomplishment entry ID to remove is invalid.' });
  }

  for (const entry of entries) {
    const entryDate = String(entry?.entryDate || '');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(entryDate) ||
      !DateTime.fromISO(entryDate, { zone: 'Asia/Manila' }).isValid ||
      typeof entry?.description !== 'string' ||
      !entry.description.trim()
    ) {
      return res.status(400).json({
        message: 'Every accomplishment needs a valid date and a non-empty description.',
      });
    }
    if (
      entry?.id !== null &&
      entry?.id !== undefined &&
      (!Number.isInteger(Number(entry.id)) || Number(entry.id) <= 0)
    ) {
      return res.status(400).json({ message: 'An accomplishment entry ID is invalid.' });
    }
  }

  const conn = await pool.getConnection();
  let transactionStarted = false;
  try {
    await conn.beginTransaction();
    transactionStarted = true;
    const savedEntries = [];

    for (const rawId of deletedIds) {
      const id = Number(rawId);
      const [existing] = await conn.query(
        'SELECT id FROM accomplishments WHERE id = ? AND personnel_id = ? AND report_month = ?',
        [id, req.body.personnelId, month]
      );
      if (existing.length === 0) {
        const error = new Error('An accomplishment entry to remove was not found.');
        error.statusCode = 404;
        throw error;
      }
      await conn.query(
        'DELETE FROM accomplishments WHERE id = ? AND personnel_id = ? AND report_month = ?',
        [id, req.body.personnelId, month]
      );
    }

    for (const entry of entries) {
      let id = entry.id ? Number(entry.id) : null;
      let reportStatus = 'Draft';
      if (id) {
        const [existing] = await conn.query(
          'SELECT id, report_status FROM accomplishments WHERE id = ? AND personnel_id = ? AND report_month = ?',
          [id, req.body.personnelId, month]
        );
        if (existing.length === 0) {
          const error = new Error('An accomplishment entry was not found for this administrator request.');
          error.statusCode = 404;
          throw error;
        }
        reportStatus = existing[0].report_status || 'Draft';
        await conn.query(
          `UPDATE accomplishments
           SET entry_date = ?, report_month = ?, description = ?
           WHERE id = ? AND personnel_id = ?`,
          [entry.entryDate, month, entry.description.trim(), id, req.body.personnelId]
        );
      } else {
        const [result] = await conn.query(
          `INSERT INTO accomplishments (personnel_id, entry_date, report_month, description, report_status)
           VALUES (?, ?, ?, ?, 'Draft')`,
          [req.body.personnelId, entry.entryDate, month, entry.description.trim()]
        );
        id = result.insertId;
      }

      savedEntries.push({
        clientId: entry.clientId,
        id,
        entryDate: entry.entryDate,
        reportMonth: month,
        description: entry.description.trim(),
        reportStatus,
      });
    }

    await conn.commit();
    transactionStarted = false;
    res.json({ ok: true, entries: savedEntries });
  } catch (err) {
    if (transactionStarted) await conn.rollback();
    if (err.statusCode !== 404) console.error('Save accomplishment entries error:', err);
    res.status(err.statusCode || 500).json({
      message: err.statusCode === 404 ? err.message : 'Failed to save accomplishment entries.',
    });
  } finally {
    conn.release();
  }
});

router.get('/reports', async (req, res) => {
  const month = req.query.month || DateTime.now().setZone('Asia/Manila').minus({ months: 1 }).toFormat('yyyy-MM');
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ message: 'A valid month in YYYY-MM format is required.' });
  }

  try {
    const monthStart = DateTime.fromFormat(month, 'yyyy-MM', { zone: 'Asia/Manila' });
    const nextMonthStart = monthStart.plus({ months: 1 });
    const [rows] = await pool.query(
      `SELECT p.id AS personnel_id, p.full_name, p.position,
              COUNT(a.id) AS entry_count,
              COALESCE(MAX(a.report_status), 'Draft') AS status
       FROM personnel p
       LEFT JOIN accomplishments a
         ON a.personnel_id = p.id AND a.report_month = ?
       WHERE p.status = 'Active' OR a.id IS NOT NULL
       GROUP BY p.id, p.full_name, p.position
       ORDER BY p.full_name ASC`,
      [month]
    );

    const [activityRows] = await pool.query(
      `SELECT personnel_id, activity, COUNT(*) AS entry_count
       FROM attendance_records
       WHERE attendance_date >= ? AND attendance_date < ? AND time_in IS NOT NULL
       GROUP BY personnel_id, activity`,
      [monthStart.toISODate(), nextMonthStart.toISODate()]
    );
    const activityCountsByPerson = new Map();
    for (const row of activityRows) {
      const counts = activityCountsByPerson.get(String(row.personnel_id)) || {};
      counts[row.activity || 'Regular Duty'] = Number(row.entry_count);
      activityCountsByPerson.set(String(row.personnel_id), counts);
    }

    res.json({
      month,
      reports: rows.map((row) => ({
        ...row,
        activityCounts: activityCountsByPerson.get(String(row.personnel_id)) || {},
      })),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load monthly reports.' });
  }
});

// 5. ACTIVITY LOGS
router.get('/logs', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, admin_label, action, change_summary, change_details, created_at
       FROM activity_logs
       ORDER BY created_at DESC
       LIMIT 100`
    );

    res.json({
      logs: rows.map((r) => ({
        id: r.id,
        timestamp: DateTime.fromJSDate(new Date(r.created_at))
          .setZone('Asia/Manila')
          .toFormat('dd LLL · hh:mm a'),
        administrator: r.admin_label,
        action: r.action,
        summary: r.change_summary,
        details: r.change_details,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load activity logs.' });
  }
});

export default router;