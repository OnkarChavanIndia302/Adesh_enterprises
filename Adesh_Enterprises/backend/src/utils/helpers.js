const { pool } = require('../config/mysql');

function generateRefCode(prefix = 'AE') {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${new Date().getFullYear()}-${rand}`;
}

async function createNotification(title, message, category, referenceId = null) {
  try {
    await pool.query(
      'INSERT INTO notifications (title, message, category, reference_id) VALUES (?, ?, ?, ?)',
      [title, message, category, referenceId]
    );
  } catch (err) {
    console.error('Notification log error:', err.message);
  }
}

async function logStatusHistory(entityType, entityId, oldStatus, newStatus, remarks = '', adminId = null) {
  try {
    await pool.query(
      'INSERT INTO request_status_history (entity_type, entity_id, old_status, new_status, remarks, changed_by) VALUES (?, ?, ?, ?, ?, ?)',
      [entityType, entityId, oldStatus, newStatus, remarks, adminId]
    );
  } catch (err) {
    console.error('Status history log error:', err.message);
  }
}

module.exports = { generateRefCode, createNotification, logStatusHistory };
