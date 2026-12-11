import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DateTime } from 'luxon';
import 'dotenv/config';
import pool from './db.js';
import { ensureAccomplishmentEntry } from './accomplishments.js';
import {
  getAttendanceStatus,
  isValidAttendanceActivity,
} from './attendanceRules.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.use(cors());
app.use(express.json());

if (!process.env.JWT_SECRET) {
  console.warn('Warning: JWT_SECRET is not set in environment variables.');
}

app.use('/api/admin', adminRoutes);

const formatPhtTime = (value) => {
  if (!value) return null;
  const dt =
    value instanceof Date
      ? DateTime.fromJSDate(value)
      : DateTime.fromSQL(String(value), { zone: 'Asia/Manila' });
  return dt.setZone('Asia/Manila').toFormat('hh:mm a');
};

// Root status route
app.get('/', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'sk-attendance-api',
    timezone: 'Asia/Manila',
  });
});

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, timezone: 'Asia/Manila' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, password_hash, role, is_active FROM admins WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    const admin = rows[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    const token = jwt.sign(
      { id: admin.id, role: admin.role, fullName: admin.full_name },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    return res.json({
      token,
      admin: {
        id: admin.id,
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Failed to sign in.' });
  }
});

// NFC tap (Time In / Time Out)
app.post('/api/attendance/tap', async (req, res) => {
  const { cardUid, activity } = req.body;
  if (!cardUid) {
    return res.status(400).json({ message: 'Card UID is required.' });
  }
  if (!isValidAttendanceActivity(activity)) {
    return res.status(400).json({ message: 'Choose a valid attendance activity before tapping.' });
  }

  const normalizedUid = String(cardUid).trim().toUpperCase();
  const nowPht = DateTime.now().setZone('Asia/Manila');
  const todayDate = nowPht.toISODate();
  const nowSql = nowPht.toFormat('yyyy-MM-dd HH:mm:ss');

  try {
    const [cards] = await pool.query(
      `SELECT c.id AS card_id, c.last4, p.id AS personnel_id, p.full_name, p.position
       FROM nfc_cards c
       JOIN personnel p ON p.id = c.personnel_id
       WHERE c.card_uid = ? AND c.status = 'Active' AND p.status = 'Active'
       LIMIT 1`,
      [normalizedUid]
    );

    if (cards.length === 0) {
      return res.status(404).json({
        message: 'Card not recognized? Ask the SK Secretary for help.',
      });
    }

    const person = cards[0];
    const conn = await pool.getConnection();
    let transactionStarted = false;
    try {
      await conn.beginTransaction();
      transactionStarted = true;

      const [existing] = await conn.query(
        `SELECT * FROM attendance_records
         WHERE personnel_id = ? AND attendance_date = ?
         LIMIT 1`,
        [person.personnel_id, todayDate]
      );

      // First tap -> TIME IN
      if (existing.length === 0 || !existing[0].time_in) {
        const status = getAttendanceStatus(activity, nowPht.hour * 60 + nowPht.minute);

        if (existing.length === 0) {
          await conn.query(
            `INSERT INTO attendance_records (personnel_id, attendance_date, time_in, status, source, activity)
             VALUES (?, ?, ?, ?, 'NFC kiosk', ?)`,
            [person.personnel_id, todayDate, nowSql, status, activity]
          );
        } else {
          await conn.query(
            `UPDATE attendance_records
             SET time_in = ?, status = ?, source = 'NFC kiosk', activity = ?
             WHERE id = ?`,
            [nowSql, status, activity, existing[0].id]
          );
        }

        await ensureAccomplishmentEntry(conn, person.personnel_id, todayDate, activity);
        await conn.commit();
        transactionStarted = false;

        return res.json({
          action: 'TAP_IN',
          headline: 'Tap in confirmed',
          subtext: `${activity} recorded at ${nowPht.toFormat('hh:mm a')}.`,
          personnel: {
            fullName: person.full_name,
            position: person.position,
          },
          activity,
          timeIn: nowPht.toFormat('hh:mm a'),
          timeOut: null,
          status,
        });
      }

      const record = existing[0];

      // Second tap -> TIME OUT
      if (!record.time_out) {
        await conn.query(
          'UPDATE attendance_records SET time_out = ? WHERE id = ?',
          [nowSql, record.id]
        );
        await conn.commit();
        transactionStarted = false;

        return res.json({
          action: 'TAP_OUT',
          headline: 'Tap out confirmed',
          subtext: `Your time-out was recorded at ${nowPht.toFormat('hh:mm a')}.`,
          personnel: {
            fullName: person.full_name,
            position: person.position,
          },
          activity: record.activity || 'Regular Duty',
          timeIn: formatPhtTime(record.time_in),
          timeOut: nowPht.toFormat('hh:mm a'),
          status: record.status,
        });
      }

      await conn.commit();
      transactionStarted = false;
      return res.json({
        action: 'ALREADY_COMPLETED',
        headline: 'Attendance already completed',
        subtext: `You already timed out today at ${formatPhtTime(record.time_out)}.`,
        personnel: {
          fullName: person.full_name,
          position: person.position,
        },
        activity: record.activity || 'Regular Duty',
        timeIn: formatPhtTime(record.time_in),
        timeOut: formatPhtTime(record.time_out),
        status: record.status,
      });
    } catch (err) {
      if (transactionStarted) await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Tap error:', err);
    return res.status(500).json({ message: 'Server error while recording tap.' });
  }
});

// JSON 404 handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SK Attendance backend running on http://localhost:${PORT}`);
});