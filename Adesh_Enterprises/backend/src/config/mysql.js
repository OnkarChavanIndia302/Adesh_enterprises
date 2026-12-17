const mysql = require('mysql2/promise');
const fs = require('fs');
require('dotenv').config();

const sslCaPath = '/etc/secrets/ca.pem';
const sslEnabled = ['true', '1', 'required'].includes(
  String(process.env.DB_SSL || '').toLowerCase()
);

const sslConfig = sslEnabled
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
      ...(fs.existsSync(sslCaPath)
        ? { ca: fs.readFileSync(sslCaPath, 'utf8') }
        : {})
    }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'adesh_enterprises',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  decimalNumbers: true,
  allowPublicKeyRetrieval: true,
  ...(sslConfig ? { ssl: sslConfig } : {})
});

async function testMySQLConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log('MySQL connected successfully');
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testMySQLConnection
};
