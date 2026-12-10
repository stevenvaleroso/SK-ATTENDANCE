import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './db.js';

const adminAccounts = [
  {
    fullName: 'Christian Kyle Valeroso',
    email: 'secretary@skpotrero.gov.ph',
    role: 'SK Secretary',
    password: process.env.SK_SECRETARY_PASSWORD,
  },
  {
    fullName: 'Hon. Allaiza Mae Alamo',
    email: 'chairman@skpotrero.gov.ph',
    role: 'SK Chairman',
    password: process.env.SK_CHAIRMAN_PASSWORD,
  },
];

async function seedAdmins() {
  try {
    for (const account of adminAccounts) {
      if (!account.password) {
        throw new Error(
          `Set the required password environment variable for ${account.email} before seeding.`
        );
      }
      if (account.password.length < 12) {
        throw new Error(
          `The password for ${account.email} must be at least 12 characters.`
        );
      }
    }

    for (const account of adminAccounts) {
      const passwordHash = await bcrypt.hash(account.password, 12);
      await pool.query(
        `INSERT INTO admins (full_name, email, password_hash, role)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           full_name = VALUES(full_name),
           password_hash = VALUES(password_hash),
           role = VALUES(role)`,
        [account.fullName, account.email, passwordHash, account.role]
      );
      console.log(`Admin account ready: ${account.email}`);
    }
  } catch (error) {
    console.error('Failed to seed admin accounts:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmins();