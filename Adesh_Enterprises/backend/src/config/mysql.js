const mysql = require('mysql2/promise');
require('dotenv').config();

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
  ...(process.env.DB_SSL === 'true' ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {})
});

async function testMySQLConnection() {
  try {
    const conn = await pool.getConnection();

    const [tmCols] = await conn.query("SHOW COLUMNS FROM labour_teams LIKE 'team_members'");
    if (tmCols.length === 0) {
      await conn.query('ALTER TABLE labour_teams ADD COLUMN team_members JSON NULL AFTER description');
    }

        const [bCols] = await conn.query("SHOW COLUMNS FROM labour_teams LIKE 'booked_by_label'");
    if (bCols.length === 0) {
      await conn.query("ALTER TABLE labour_teams ADD COLUMN booked_by_label VARCHAR(200) NULL AFTER assigned_project");
    }
    const [projCols] = await conn.query("SHOW COLUMNS FROM labour_teams LIKE 'assigned_project'");
    
        await conn.query("ALTER TABLE labour_teams MODIFY COLUMN availability VARCHAR(50) NOT NULL DEFAULT 'Available'");
    const [ltDetailCols] = await conn.query("SHOW COLUMNS FROM labour_teams LIKE 'booking_status_detail'");
    if (ltDetailCols.length === 0) {
      await conn.query("ALTER TABLE labour_teams ADD COLUMN booking_status_detail VARCHAR(255) NULL AFTER availability");
    }

    const [mlDetailCols] = await conn.query("SHOW COLUMNS FROM my_labours LIKE 'booking_status_detail'");
    if (mlDetailCols.length === 0) {
      await conn.query("ALTER TABLE my_labours ADD COLUMN booking_status_detail VARCHAR(255) NULL AFTER assigned_project");
    }

    await conn.query(`
      UPDATE labour_teams lt
      JOIN managers m ON lt.manager_id = m.id
      SET lt.availability = 'Booked',
          lt.booking_status_detail = CONCAT('Booked (Manager) - ', m.name)
      WHERE lt.manager_id IS NOT NULL
        AND (lt.booking_status_detail IS NULL OR lt.booking_status_detail = '')
    `);

    await conn.query(`
      UPDATE my_labours ml
      JOIN managers m ON ml.manager_id = m.id
      SET ml.booking_status_detail = CONCAT('Booked (Manager) - ', m.name)
      WHERE ml.manager_id IS NOT NULL
        AND (ml.booking_status_detail IS NULL OR ml.booking_status_detail = '')
    `);
if (projCols.length === 0) {
      await conn.query('ALTER TABLE labour_teams ADD COLUMN assigned_project VARCHAR(200) NULL AFTER availability');
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS my_labours (
        id INT AUTO_INCREMENT PRIMARY KEY,
        labour_code VARCHAR(32) NOT NULL UNIQUE,
        source_registration_id INT NULL,
        source_type ENUM('Direct Entry', 'Approved Registration') NOT NULL DEFAULT 'Direct Entry',
        name VARCHAR(150) NOT NULL,
        contact_number VARCHAR(30) NOT NULL,
        address VARCHAR(255) DEFAULT '',
        location VARCHAR(150) NOT NULL,
        specialization VARCHAR(150) NOT NULL,
        experience_years INT DEFAULT 0,
        daily_wage DECIMAL(10,2) DEFAULT 750.00,
        assigned_project VARCHAR(200) DEFAULT '',
        aadhaar_number VARCHAR(32) DEFAULT '',
        bank_account VARCHAR(64) DEFAULT '',
        bank_ifsc VARCHAR(32) DEFAULT '',
        aadhaar_s3_key VARCHAR(255) DEFAULT '',
        passbook_s3_key VARCHAR(255) DEFAULT '',
        kyc_verified TINYINT(1) DEFAULT 0,
        status ENUM('Active', 'On Leave', 'Inactive') DEFAULT 'Active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    console.log('? MySQL connected successfully');
    conn.release();
  } catch (err) {
    console.error('? MySQL connection failed:', err.message);
  }
}

module.exports = { pool, testMySQLConnection };
