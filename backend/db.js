import mysql from 'mysql2/promise';
import 'dotenv/config';

const dbHost = (process.env.DB_HOST || '').trim();
const isLocalHost = ['localhost', '127.0.0.1', '::1', ''].includes(
  dbHost.toLowerCase()
);

const pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: isLocalHost,
  ssl: isLocalHost
    ? undefined
    : {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
      },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+08:00',
});

export default pool;