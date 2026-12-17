const bcrypt = require('bcryptjs');
const { pool } = require('../config/mysql');
require('dotenv').config();

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@adeshenterprises.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const fullName = 'Adesh Enterprises Owner';

  try {
    const hash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO admin_users (full_name, email, password_hash, role, phone)
       VALUES (?, ?, ?, 'owner', '+91 98230 45120')
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
      [fullName, email, hash]
    );
    console.log(`✅ Owner account ready -> Email: ${email} | Password: ${password}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed owner account:', err.message);
    process.exit(1);
  }
}

seedAdmin();
