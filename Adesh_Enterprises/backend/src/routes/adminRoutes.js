const path = require('path');
﻿const express = require('express');
const multer = require('multer');
const { pool } = require('../config/mysql');
const ProjectGallery = require('../models/ProjectGallery');
const { uploadImageAsset } = require('../config/cloudinary');
const { authenticateOwner } = require('../middleware/authMiddleware');
const fs = require('fs');
const { logStatusHistory } = require('../utils/helpers');
const { uploadLabourKycDoc, getLabourKycAccessUrl, uploadManagerKycDoc, getManagerKycAccessUrl, resolveLocalKycPath, isS3Configured } = require('../config/s3');

async function safeUploadManagerKycDoc({ managerCode, docType, file }) {
const safeCode = String(managerCode || 'MGR').replace(/[^A-Za-z0-9_-]/g, '_');
const safeDoc = docType === 'passbook' ? 'passbook' : 'aadhaar';
const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
const objectKey = `managers/${safeCode}/${safeDoc}-${Date.now()}${ext}`;
try {
await Promise.race([
  uploadManagerKycDoc({ managerCode, docType, file }),
  new Promise((_, reject) => setTimeout(() => reject(new Error('S3 upload timeout')), 5000))
]);
return { key: objectKey };
} catch (_) {
const localPath = resolveLocalKycPath(objectKey);
fs.mkdirSync(path.dirname(localPath), { recursive: true });
fs.writeFileSync(localPath, file.buffer);
return { key: objectKey };
}
}

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Protect all admin routes
router.use(authenticateOwner);

const ALLOWED_TABLES = {
  labour_registrations: 'labour_registrations',
  labour_requests: 'labour_requests',
  building_contracts: 'building_contracts',
  contract_work_requests: 'contract_work_requests',
  service_requests: 'service_requests',
  contact_enquiries: 'contact_enquiries'
};

const VALID_STATUSES = ['Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed'];

// ============================================================================
// 1. DASHBOARD OVERVIEW & ANALYTICS
// ============================================================================
router.get('/overview', async (req, res) => {
  try {
    const [
      [labourReg],
      [labourReq],
      [buildingReq],
      [contractReq],
      [serviceReq],
      [enquiries],
      [projectsCount],
      [quotesCount],
      [unreadNotifs],
      [recentHistory]
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending FROM labour_registrations"),
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending, SUM(status = 'In Progress') AS active FROM labour_requests"),
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending, SUM(status = 'In Progress') AS active FROM building_contracts"),
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending FROM contract_work_requests"),
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending FROM service_requests"),
      pool.query("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending FROM contact_enquiries"),
      pool.query('SELECT COUNT(*) AS total FROM projects'),
      pool.query("SELECT COUNT(*) AS total, COALESCE(SUM(total_estimated_cost), 0) AS total_value FROM quotations"),
      pool.query('SELECT COUNT(*) AS unread FROM notifications WHERE is_read = FALSE'),
      pool.query('SELECT * FROM request_status_history ORDER BY changed_at DESC LIMIT 10')
    ]);

    res.json({
      success: true,
      stats: {
        labourRegistrations: labourReg[0],
        labourRequests: labourReq[0],
        buildingContracts: buildingReq[0],
        contractWorkRequests: contractReq[0],
        serviceRequests: serviceReq[0],
        contactEnquiries: enquiries[0],
        projects: projectsCount[0],
        quotations: quotesCount[0],
        unreadNotifications: unreadNotifs[0].unread
      },
      recentActivity: recentHistory
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 2. NOTIFICATIONS
// ============================================================================
router.get('/notifications', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 30');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/notifications/mark-read', async (req, res) => {
  try {
    const { id } = req.body;
    if (id) {
      await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = ?', [id]);
    } else {
      await pool.query('UPDATE notifications SET is_read = TRUE');
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 3. UNIFIED REQUEST MANAGEMENT (Search, Filter, Pagination, Status, Delete)
// ============================================================================
router.get('/records/:table', async (req, res) => {
  try {
    const table = ALLOWED_TABLES[req.params.table];
    if (!table) {
      return res.status(400).json({ success: false, message: 'Invalid entity table.' });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const { status, search, category } = req.query;

    let where = 'WHERE 1=1';
    const params = [];

    if (status && status !== 'All') {
      where += ' AND status = ?';
      params.push(status);
    }

    if (category && table === 'service_requests' && category !== 'All') {
      where += ' AND service_category = ?';
      params.push(category);
    }

    if (search) {
      const term = `%${search}%`;
      if (table === 'labour_registrations') {
        where += ' AND (name LIKE ? OR contact_number LIKE ? OR location LIKE ? OR specialization LIKE ?)';
        params.push(term, term, term, term);
      } else if (table === 'labour_requests') {
        where += ' AND (reference_code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR work_location LIKE ? OR work_type LIKE ?)';
        params.push(term, term, term, term, term);
      } else if (table === 'building_contracts') {
        where += ' AND (reference_code LIKE ? OR name LIKE ? OR contact LIKE ? OR site_location LIKE ? OR building_type LIKE ?)';
        params.push(term, term, term, term, term);
      } else if (table === 'contract_work_requests') {
        where += ' AND (reference_code LIKE ? OR name LIKE ? OR contact LIKE ? OR work_type LIKE ? OR site_location LIKE ?)';
        params.push(term, term, term, term, term);
      } else if (table === 'service_requests') {
        where += ' AND (reference_code LIKE ? OR customer_name LIKE ? OR contact_number LIKE ? OR site_location LIKE ?)';
        params.push(term, term, term, term);
      } else if (table === 'contact_enquiries') {
        where += ' AND (name LIKE ? OR contact_number LIKE ? OR location LIKE ? OR motive LIKE ?)';
        params.push(term, term, term, term);
      }
    }

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM ${table} ${where}`, params);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT * FROM ${table} ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single record + status history
router.get('/records/:table/:id', async (req, res) => {
  try {
    const table = ALLOWED_TABLES[req.params.table];
    if (!table) return res.status(400).json({ success: false, message: 'Invalid entity table.' });

    const [rows] = await pool.query(`SELECT * FROM ${table} WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Record not found.' });

    const [history] = await pool.query(
      'SELECT * FROM request_status_history WHERE entity_type = ? AND entity_id = ? ORDER BY changed_at DESC',
      [table, req.params.id]
    );

    res.json({ success: true, data: rows[0], history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET KYC document access URLs for a Labour Registration before approving
router.get('/records/labour_registrations/:id/kyc-urls', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM labour_registrations WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }
    const reg = rows[0];
    const aadhaar = await getLabourKycAccessUrl(reg.aadhaar_s3_key, reg.id);
    const passbook = await getLabourKycAccessUrl(reg.passbook_s3_key, reg.id);
    res.json({ success: true, name: reg.name, aadhaar, passbook });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update status & admin notes
router.put('/records/:table/:id/status', async (req, res) => {
  try {
    const table = ALLOWED_TABLES[req.params.table];
    if (!table) return res.status(400).json({ success: false, message: 'Invalid entity table.' });

    const { status, admin_notes } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const [existing] = await pool.query(`SELECT status FROM ${table} WHERE id = ?`, [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Record not found.' });

    const oldStatus = existing[0].status;
    await pool.query(
      `UPDATE ${table} SET status = ?, admin_notes = COALESCE(?, admin_notes) WHERE id = ?`,
      [status, admin_notes !== undefined ? admin_notes : null, req.params.id]
    );

    await logStatusHistory(table, Number(req.params.id), oldStatus, status, admin_notes || '', req.admin.id);

    if (table === 'labour_requests') {
      const [lrRows] = await pool.query('SELECT * FROM labour_requests WHERE id = ?', [req.params.id]);
      const lr = lrRows[0];
      if (lr && lr.team_id) {
        if (status === 'Accepted' || status === 'In Progress') {
          const [teamRows] = await pool.query('SELECT contractor_name, manager_id FROM labour_teams WHERE id = ?', [lr.team_id]);
          const teamName = (teamRows[0]?.contractor_name || '').trim() || `Team #${lr.team_id}`;
          const externalParty = String(lr.customer_name || '').trim() || ('Request #' + lr.id);
          const bookedLabel = 'Booked (External) - ' + externalParty;
          await pool.query(
            "UPDATE labour_teams SET availability = 'Booked', assigned_project = ?, booking_status_detail = ?, booked_by_label = ? WHERE id = ?",
            [lr.work_location || '', bookedLabel, bookedLabel, lr.team_id]
          );
        } else if (status === 'Completed' || status === 'Rejected') {
          const [teamRows] = await pool.query('SELECT manager_id FROM labour_teams WHERE id = ?', [lr.team_id]);
          const mgrId = teamRows[0]?.manager_id;
          if (mgrId) {
            const [mgrRows] = await pool.query('SELECT name FROM managers WHERE id = ?', [mgrId]);
            const mgrName = (mgrRows[0]?.name || '').trim() || `Manager #${mgrId}`;
            await pool.query(
              "UPDATE labour_teams SET availability = 'Booked', booked_by_label = ? WHERE id = ?",
              [`Booked by Manager - ${mgrName}`, lr.team_id]
            );
          } else {
            await pool.query(
              "UPDATE labour_teams SET availability = 'Available', booking_status_detail = NULL, booked_by_label = NULL WHERE id = ?",
              [lr.team_id]
            );
          }
        }
      }
    }

    // If a labour_registration is Accepted, optionally auto-create or make ready in labour_teams
    if (table === 'labour_registrations' && status === 'Accepted' && req.body.addToTeams) {
      const [regRows] = await pool.query('SELECT * FROM labour_registrations WHERE id = ?', [req.params.id]);
      const reg = regRows[0];
      await pool.query(
        `INSERT INTO labour_teams (contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, description)
         VALUES (?, ?, ?, 1, ?, ?, 'Available', ?)`,
        [reg.name, reg.contact_number, reg.location, reg.specialization, Number(req.body.daily_rate) || 750, `${reg.experience_years} yrs experience`]
      );
    }

    if (table === 'labour_registrations' && status === 'Accepted') {
      const [regRows] = await pool.query('SELECT * FROM labour_registrations WHERE id = ?', [req.params.id]);
      if (regRows.length > 0) {
        const reg = regRows[0];
        const [existing] = await pool.query('SELECT id, labour_code FROM my_labours WHERE source_registration_id = ? LIMIT 1', [reg.id]);
        const hasDocs = Boolean(reg.aadhaar_s3_key && reg.passbook_s3_key);
        const verifiedFlag = req.body.kyc_verified !== undefined
          ? (req.body.kyc_verified ? 1 : 0)
          : (hasDocs ? 1 : 0);

        if (existing.length === 0) {
          let code = `LBR-${1000 + Number(reg.id)}`;
          const [codeCollision] = await pool.query('SELECT id FROM my_labours WHERE labour_code = ? LIMIT 1', [code]);
          if (codeCollision.length > 0) {
            code = `LBR-${1000 + Number(reg.id)}-${Date.now().toString().slice(-4)}`;
          }
          await pool.query(
            `INSERT INTO my_labours
             (labour_code, source_registration_id, source_type, name, contact_number, address, location, specialization, experience_years, aadhaar_s3_key, passbook_s3_key, kyc_verified, notes)
             VALUES (?, ?, 'Approved Registration', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              code,
              reg.id,
              reg.name,
              reg.contact_number,
              reg.address || '',
              reg.location || '',
              reg.specialization || 'General Labour',
              Number(reg.experience_years) || 0,
              reg.aadhaar_s3_key || '',
              reg.passbook_s3_key || '',
              verifiedFlag,
              admin_notes || 'Approved from Labour Registrations'
            ]
          );
        } else {
          await pool.query(
            `UPDATE my_labours
             SET aadhaar_s3_key = COALESCE(NULLIF(?, ''), aadhaar_s3_key),
                 passbook_s3_key = COALESCE(NULLIF(?, ''), passbook_s3_key),
                 kyc_verified = GREATEST(kyc_verified, ?)
             WHERE id = ?`,
            [reg.aadhaar_s3_key || '', reg.passbook_s3_key || '', verifiedFlag, existing[0].id]
          );
        }
      }
    }

    res.json({ success: true, message: `Status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE record
router.delete('/records/:table/:id', async (req, res) => {
  try {
    const table = ALLOWED_TABLES[req.params.table];
    if (!table) return res.status(400).json({ success: false, message: 'Invalid entity table.' });

    await pool.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Record deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 4. MANAGE LABOUR TEAMS (CRUD + Availability)
// ============================================================================
router.get('/labour-teams', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT lt.*, m.name AS manager_name FROM labour_teams lt LEFT JOIN managers m ON lt.manager_id = m.id ORDER BY lt.created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/labour-teams', async (req, res) => {
  try {
    const { contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, assigned_project, description, team_members } = req.body;
    const cleanMembers = Array.isArray(team_members)
      ? team_members.filter((m) => m && String(m.name || '').trim()).map((m) => ({ name: String(m.name).trim(), role: String(m.role || 'Worker').trim() }))
      : [];
    const [result] = await pool.query(
      `INSERT INTO labour_teams (contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, assigned_project, description, team_members)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [contractor_name, contact_number, location, Number(available_labourers), specialization, Number(daily_rate), availability || 'Available', assigned_project || '', description || '', JSON.stringify(cleanMembers)]
    );
    res.status(201).json({ success: true, id: result.insertId, message: 'Labour team added.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/labour-teams/:id', async (req, res) => {
  try {
    const { contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, assigned_project, description, team_members } = req.body;
    const cleanMembers = Array.isArray(team_members)
      ? team_members.filter((m) => m && String(m.name || '').trim()).map((m) => ({ name: String(m.name).trim(), role: String(m.role || 'Worker').trim() }))
      : [];
    await pool.query(
      `UPDATE labour_teams
       SET contractor_name = ?, contact_number = ?, location = ?, available_labourers = ?,
           specialization = ?, daily_rate = ?, availability = ?, assigned_project = ?, description = ?, team_members = ?
       WHERE id = ?`,
      [contractor_name, contact_number, location, Number(available_labourers), specialization, Number(daily_rate), availability, assigned_project || '', description || '', JSON.stringify(cleanMembers), req.params.id]
    );
    res.json({ success: true, message: 'Labour team updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/labour-teams/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM labour_teams WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Labour team removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 5. MANAGE PROJECTS (Cloudinary + MySQL + MongoDB)
// ============================================================================
async function ensureProjectExtraColumns() {
  const cols = [
    ['project_status', "VARCHAR(60) NOT NULL DEFAULT 'Running'"],
    ['manager_id', 'INT NULL'],
    ['project_start_date', 'DATE NULL'],
    ['estimated_value', 'DECIMAL(14,2) NULL'],
    ['project_type', "VARCHAR(80) NOT NULL DEFAULT 'With Material'"]
  ];
  for (const [col, def] of cols) {
    try {
      await pool.query(`ALTER TABLE projects ADD COLUMN ${col} ${def}`);
    } catch (_) {}
  }
}

router.get('/projects', async (req, res) => {
  try {
    await ensureProjectExtraColumns();
    const [projects] = await pool.query(`
      SELECT p.*, m.name AS manager_name, m.manager_code AS manager_code
      FROM projects p
      LEFT JOIN managers m ON p.manager_id = m.id
      ORDER BY p.created_at DESC
    `);
    res.json({ success: true, data: projects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post(
  '/projects',
  upload.fields([
    { name: 'cover_image', maxCount: 1 },
    { name: 'before_image', maxCount: 1 },
    { name: 'after_image', maxCount: 1 },
    { name: 'gallery_photos', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const {
        project_name, location, work_type, description, days_taken, completion_date,
        cover_image_url, before_image_url, after_image_url,
        architecturalTags, materialsUsed, highlights, clientTestimonial, is_featured
      } = req.body;

      if (!project_name || !location || !work_type || !description) {
        return res.status(400).json({ success: false, message: 'Missing mandatory project fields.' });
      }

      let finalCover = cover_image_url || 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1200&q=80';
      let finalBefore = before_image_url || '';
      let finalAfter = after_image_url || '';
      const galleryPhotos = [];

      if (req.files?.cover_image?.[0]) {
        const up = await uploadImageAsset(req.files.cover_image[0], 'adesh_enterprises/covers');
        finalCover = up.url;
        galleryPhotos.push({ url: up.url, publicId: up.publicId, stage: 'Showcase', caption: `${project_name} - Main View` });
      } else if (finalCover) {
        galleryPhotos.push({ url: finalCover, stage: 'Showcase', caption: `${project_name} - Main View` });
      }

      if (req.files?.before_image?.[0]) {
        const up = await uploadImageAsset(req.files.before_image[0], 'adesh_enterprises/before_after');
        finalBefore = up.url;
      }

      if (req.files?.after_image?.[0]) {
        const up = await uploadImageAsset(req.files.after_image[0], 'adesh_enterprises/before_after');
        finalAfter = up.url;
      }

      if (req.files?.gallery_photos?.length) {
        for (const f of req.files.gallery_photos) {
          const up = await uploadImageAsset(f, 'adesh_enterprises/gallery');
          galleryPhotos.push({ url: up.url, publicId: up.publicId, stage: 'Showcase', caption: project_name });
        }
      }

      const pickScalar = (v) => (Array.isArray(v) ? v[v.length - 1] : v);
      const rawStartDate = pickScalar(req.body.project_start_date);
      const rawCompDate = pickScalar(completion_date);
      const effectiveCompletionDate =
        (rawCompDate && /^\d{4}-\d{2}-\d{2}$/.test(String(rawCompDate).trim()) && String(rawCompDate).trim()) ||
        (rawStartDate && /^\d{4}-\d{2}-\d{2}$/.test(String(rawStartDate).trim()) && String(rawStartDate).trim()) ||
        new Date().toISOString().slice(0, 10);

      await ensureProjectExtraColumns();
      const rawStatus = pickScalar(req.body.project_status);
      const cleanStatus = rawStatus && String(rawStatus).trim() ? String(rawStatus).trim() : 'Running';
      const rawManagerId = pickScalar(req.body.manager_id);
      const parsedManagerId = rawManagerId && !Number.isNaN(Number(rawManagerId)) && Number(rawManagerId) > 0 ? Number(rawManagerId) : null;
      const cleanStartDate =
        rawStartDate && /^\d{4}-\d{2}-\d{2}$/.test(String(rawStartDate).trim()) ? String(rawStartDate).trim() : null;
      const rawEstVal = pickScalar(req.body.estimated_value);
      const parsedEstVal = rawEstVal !== undefined && rawEstVal !== '' && !Number.isNaN(Number(rawEstVal)) ? Number(rawEstVal) : null;
      const rawProjType = pickScalar(req.body.project_type);
      const cleanProjType = rawProjType && String(rawProjType).trim() ? String(rawProjType).trim() : 'With Material';

      const [result] = await pool.query(
        `INSERT INTO projects (project_name, location, work_type, description, days_taken, completion_date, cover_image_url, before_image_url, after_image_url, is_featured, project_status, manager_id, project_start_date, estimated_value, project_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          project_name,
          location,
          work_type,
          description,
          Number(days_taken) || 30,
          effectiveCompletionDate,
          finalCover,
          finalBefore,
          finalAfter,
          is_featured === 'false' || is_featured === false ? 0 : 1,
          cleanStatus,
          parsedManagerId,
          cleanStartDate,
          parsedEstVal,
          cleanProjType
        ]
      );

      if (parsedManagerId) {
        try {
          await pool.query('UPDATE managers SET assigned_project = ? WHERE id = ?', [project_name, parsedManagerId]);
        } catch (_) {}
      }

      const mysqlProjectId = result.insertId;
      // Save rich gallery metadata in MongoDB
      try {
        const parseCSV = (val) =>
          Array.isArray(val) ? val : typeof val === 'string' && val.trim() ? val.split(',').map((s) => s.trim()) : [];

        const mongoDoc = await ProjectGallery.create({
          mysqlProjectId,
          projectName: project_name,
          location,
          workType: work_type,
          photos: galleryPhotos,
          beforePhoto: { url: finalBefore },
          afterPhoto: { url: finalAfter },
          architecturalTags: parseCSV(architecturalTags),
          materialsUsed: parseCSV(materialsUsed),
          highlights: parseCSV(highlights),
          clientTestimonial: clientTestimonial || ''
        });

        await pool.query('UPDATE projects SET mongo_gallery_id = ? WHERE id = ?', [
          mongoDoc._id.toString(),
          mysqlProjectId
        ]);
      } catch (mongoErr) {
        console.warn('MongoDB metadata save skipped:', mongoErr.message);
      }

      res.status(201).json({
        success: true,
        id: mysqlProjectId,
        message: 'Project published to public gallery successfully.'
      });
    } catch (err) {
      console.error('Create project error:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.put(
  '/projects/:id',
  upload.fields([
    { name: 'cover_image', maxCount: 1 },
    { name: 'before_image', maxCount: 1 },
    { name: 'after_image', maxCount: 1 },
    { name: 'gallery_photos', maxCount: 15 }
  ]),
  async (req, res) => {
    try {
      const projectId = Number(req.params.id);
      if (!projectId) {
        return res.status(400).json({ success: false, message: 'Invalid project ID.' });
      }

      await ensureProjectExtraColumns();

      const [existingRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [projectId]);
      if (!existingRows.length) {
        return res.status(404).json({ success: false, message: 'Project not found.' });
      }
      const existing = existingRows[0];

      const pickScalar = (v) => (Array.isArray(v) ? v[v.length - 1] : v);
      const project_name = String(pickScalar(req.body.project_name) || existing.project_name || '').trim();
      const location = String(pickScalar(req.body.location) || existing.location || '').trim();
      const work_type = String(pickScalar(req.body.work_type) || existing.work_type || 'Whole Building Construction').trim();
      const description = String(pickScalar(req.body.description) || existing.description || '').trim();
      const project_status = String(pickScalar(req.body.project_status) || existing.project_status || 'Running').trim();
      const rawMgr = pickScalar(req.body.manager_id ?? req.body.assigned_manager_id);
      const parsedManagerId =
        rawMgr === '' || rawMgr === undefined || rawMgr === null
          ? null
          : !Number.isNaN(Number(rawMgr)) && Number(rawMgr) > 0
            ? Number(rawMgr)
            : existing.manager_id ?? null;

      const rawStart = pickScalar(req.body.project_start_date);
      const cleanStartDate =
        rawStart && /^\d{4}-\d{2}-\d{2}$/.test(String(rawStart).trim())
          ? String(rawStart).trim()
          : existing.project_start_date
            ? String(existing.project_start_date).slice(0, 10)
            : null;

      const rawComp = pickScalar(req.body.completion_date ?? req.body.end_date);
      const cleanCompletionDate =
        rawComp && /^\d{4}-\d{2}-\d{2}$/.test(String(rawComp).trim())
          ? String(rawComp).trim()
          : existing.completion_date
            ? String(existing.completion_date).slice(0, 10)
            : new Date().toISOString().slice(0, 10);

      const rawDays = pickScalar(req.body.days_taken);
      const numDays = Number(rawDays);
      const existingDays = Number(existing.days_taken);
      const parsedDays = rawDays !== undefined && rawDays !== '' && Number.isFinite(numDays)
        ? numDays
        : Number.isFinite(existingDays) && existingDays > 0
          ? existingDays
          : 30;

      const rawEst = pickScalar(req.body.estimated_value);
      const numEst = Number(rawEst);
      const numExistingEst = existing.estimated_value !== null && existing.estimated_value !== undefined ? Number(existing.estimated_value) : null;
      const parsedEst = rawEst !== undefined && rawEst !== '' && Number.isFinite(numEst)
        ? numEst
        : numExistingEst !== null && Number.isFinite(numExistingEst)
          ? numExistingEst
          : null;

      const rawProjType = pickScalar(req.body.project_type);
      const cleanProjType =
        rawProjType && String(rawProjType).trim()
          ? String(rawProjType).trim()
          : existing.project_type || 'With Material';

      const isFeaturedVal =
        req.body.is_featured === undefined
          ? existing.is_featured ?? 1
          : req.body.is_featured === 'false' || req.body.is_featured === false
            ? 0
            : 1;

      let finalCover = existing.cover_image_url || '';
      let finalBefore = existing.before_image_url || '';
      let finalAfter = existing.after_image_url || '';
      const keptUrlSet = null; const appendedPhotos = [];
      const captionBase = String(pickScalar(req.body.progress_caption) || '').trim() || project_name;

      if (req.files?.cover_image?.[0]) {
        const up = await uploadImageAsset(req.files.cover_image[0], 'adesh_enterprises/covers');
        finalCover = up.url;
        appendedPhotos.push({ url: up.url, publicId: up.publicId, stage: 'Cover', caption: `${project_name} - Cover` });
      }
      if (req.files?.before_image?.[0]) {
        const up = await uploadImageAsset(req.files.before_image[0], 'adesh_enterprises/before_after');
        finalBefore = up.url;
        appendedPhotos.push({ url: up.url, publicId: up.publicId, stage: 'Before', caption: `${project_name} - Before` });
      }
      if (req.files?.after_image?.[0]) {
        const up = await uploadImageAsset(req.files.after_image[0], 'adesh_enterprises/before_after');
        finalAfter = up.url;
        appendedPhotos.push({ url: up.url, publicId: up.publicId, stage: 'After', caption: `${project_name} - After` });
      }
      if (req.files?.gallery_photos?.length) {
        for (const f of req.files.gallery_photos) {
          const up = await uploadImageAsset(f, 'adesh_enterprises/gallery');
          appendedPhotos.push({ url: up.url, publicId: up.publicId, stage: 'Progress', caption: captionBase });
        }
      }

      await pool.query(
        `UPDATE projects
         SET project_name = ?, location = ?, work_type = ?, description = ?, days_taken = ?,
             completion_date = ?, cover_image_url = ?, before_image_url = ?, after_image_url = ?,
             is_featured = ?, project_status = ?, manager_id = ?, project_start_date = ?,
             estimated_value = ?, project_type = ?
         WHERE id = ?`,
        [
          project_name,
          location,
          work_type,
          description,
          parsedDays,
          cleanCompletionDate,
          finalCover,
          finalBefore,
          finalAfter,
          isFeaturedVal,
          project_status,
          parsedManagerId,
          cleanStartDate,
          parsedEst,
          cleanProjType,
          projectId
        ]
      );

      if (parsedManagerId) {
        try {
          await pool.query('UPDATE managers SET assigned_project = ? WHERE id = ?', [project_name, parsedManagerId]);
        } catch (_) {}
      }

      try {
        let galleryDoc = await ProjectGallery.findOne({ mysqlProjectId: projectId });
        if (!galleryDoc) {
          galleryDoc = await ProjectGallery.create({
            mysqlProjectId: projectId,
            projectName: project_name,
            location,
            workType: work_type,
            photos: appendedPhotos,
            beforePhoto: { url: finalBefore },
            afterPhoto: { url: finalAfter }
          });
        } else {
          galleryDoc.projectName = project_name;
          galleryDoc.location = location;
          galleryDoc.workType = work_type;
          if (finalBefore) galleryDoc.beforePhoto = { url: finalBefore };
          if (finalAfter) galleryDoc.afterPhoto = { url: finalAfter };
          const existingList = Array.isArray(galleryDoc.photos) ? galleryDoc.photos.filter(function(item){return item && item.url;}) : [];
          const keptGallery = keptUrlSet ? existingList.filter(function(item){return keptUrlSet.has(item.url);}) : existingList;
          const seenPhotoUrls = new Set();
          const mergedPhotos = [];
          keptGallery.concat(appendedPhotos).forEach(function(item){if(item&&item.url&&!seenPhotoUrls.has(item.url)){seenPhotoUrls.add(item.url);mergedPhotos.push(item);}});
          const appendedSafe = appendedPhotos.map(function(ap, idx){ if (!ap || !ap.url) return null; const exists = mergedPhotos.some(function(m){ return m.url === ap.url; }); return exists ? Object.assign({}, ap, { _idx: idx }) : ap; }).filter(Boolean); const finalUnique = []; const seenFinal = new Set(); mergedPhotos.concat(appendedSafe).forEach(function(item){ if (!item || !item.url) return; const key = item._idx ? (item.url + '#' + item._idx) : item.url; if (!seenFinal.has(key)) { seenFinal.add(key); const cleanItem = Object.assign({}, item); delete cleanItem._idx; finalUnique.push(cleanItem); } }); galleryDoc.photos = finalUnique;
          await galleryDoc.save();
        }
        if (galleryDoc?._id) {
          await pool.query('UPDATE projects SET mongo_gallery_id = ? WHERE id = ?', [
            galleryDoc._id.toString(),
            projectId
          ]);
        }
      } catch (mongoErr) {
        console.warn('MongoDB gallery update skipped:', mongoErr.message);
      }

      res.json({
        success: true,
        message: 'Project details and photos updated successfully.',
        addedPhotosCount: appendedPhotos.length
      });
    } catch (err) {
      console.error('Update project error:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.delete('/projects/:id', async (req, res) => {
  try {
    const projectId = Number(req.params.id);
    const childTables = ['project_progress', 'project_updates', 'project_photos', 'project_materials'];
    for (const tbl of childTables) {
      try {
        await pool.query(`DELETE FROM ${tbl} WHERE project_id = ?`, [projectId]);
      } catch (_) {}
    }
    try {
      await pool.query('SET FOREIGN_KEY_CHECKS = 0');
      await pool.query('DELETE FROM projects WHERE id = ?', [projectId]);
    } finally {
      await pool.query('SET FOREIGN_KEY_CHECKS = 1');
    }
    try {
      await ProjectGallery.deleteOne({ mysqlProjectId: projectId });
    } catch (_) {}
    res.json({ success: true, message: 'Project deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 6. QUOTATION MANAGEMENT SYSTEM
// ============================================================================
router.get('/quotations', async (req, res) => {
  try {
    const { search, status } = req.query;
    let sql = 'SELECT * FROM quotations WHERE 1=1';
    const params = [];
    if (status && status !== 'All') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (quotation_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR site_location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/quotations', async (req, res) => {
  try {
    const {
      customer_name, customer_phone, customer_email, site_location,
      related_request_type, related_request_id, work_details,
      labour_charges, material_charges, validity_date, terms_and_conditions
    } = req.body;

    if (!customer_name || !customer_phone || !site_location || !work_details || !validity_date) {
      return res.status(400).json({ success: false, message: 'Please fill all required quotation fields.' });
    }

    const labour = Number(labour_charges) || 0;
    const material = Number(material_charges) || 0;
    const total = labour + material;
    const quotationCode = `QT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const accessPin = String(Math.floor(100000 + Math.random() * 900000));

    const [result] = await pool.query(
      `INSERT INTO quotations
       (quotation_code, access_pin, customer_name, customer_phone, customer_email, site_location,
        related_request_type, related_request_id, work_details, labour_charges, material_charges,
        total_estimated_cost, validity_date, terms_and_conditions, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent', ?)`,
      [
        quotationCode, accessPin, customer_name, customer_phone, customer_email || '', site_location,
        related_request_type || null, related_request_id || null, work_details,
        labour, material, total, validity_date,
        terms_and_conditions || '1. 40% advance upon work commencement.\n2. Material rates subject to market fluctuations.\n3. All work guaranteed as per standard IS codes.',
        req.admin.id
      ]
    );

    res.status(201).json({
      success: true,
      id: result.insertId,
      quotation_code: quotationCode,
      access_pin: accessPin,
      message: `Quotation ${quotationCode} created! Customer Access PIN: ${accessPin}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/quotations/:id', async (req, res) => {
  try {
    const {
      customer_name, customer_phone, site_location, work_details,
      labour_charges, material_charges, validity_date, terms_and_conditions, status
    } = req.body;
    const total = (Number(labour_charges) || 0) + (Number(material_charges) || 0);
    await pool.query(
      `UPDATE quotations
       SET customer_name = ?, customer_phone = ?, site_location = ?, work_details = ?,
           labour_charges = ?, material_charges = ?, total_estimated_cost = ?,
           validity_date = ?, terms_and_conditions = ?, status = ?
       WHERE id = ?`,
      [customer_name, customer_phone, site_location, work_details, Number(labour_charges), Number(material_charges), total, validity_date, terms_and_conditions, status, req.params.id]
    );
    res.json({ success: true, message: 'Quotation updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/quotations/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM quotations WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Quotation deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================================
// 7. WEBSITE SETTINGS
// ============================================================================
router.put('/settings', async (req, res) => {
  try {
    const {
      company_name, tagline, phone_primary, phone_secondary, whatsapp_number,
      email, office_address, working_hours, years_experience, projects_completed,
      skilled_workers, happy_clients
    } = req.body;

    await pool.query(
      `UPDATE company_settings
       SET company_name = ?, tagline = ?, phone_primary = ?, phone_secondary = ?,
           whatsapp_number = ?, email = ?, office_address = ?, working_hours = ?,
           years_experience = ?, projects_completed = ?, skilled_workers = ?, happy_clients = ?
       WHERE id = 1`,
      [
        company_name, tagline, phone_primary, phone_secondary, whatsapp_number,
        email, office_address, working_hours,
        Number(years_experience), Number(projects_completed), Number(skilled_workers), Number(happy_clients)
      ]
    );
    res.json({ success: true, message: 'Website settings saved successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ============================================================================
// MY LABOURS (Tushar's Direct & Approved Workers + S3 KYC Docs by Labour ID)
// ============================================================================
router.get('/my-labours', async (req, res) => {
  try {
    const { search, kyc } = req.query;
    let sql = 'SELECT * FROM my_labours WHERE 1=1';
    const params = [];
    if (kyc === 'verified') {
      sql += ' AND kyc_verified = 1';
    } else if (kyc === 'pending') {
      sql += ' AND kyc_verified = 0';
    }
    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ' AND (labour_code LIKE ? OR name LIKE ? OR contact_number LIKE ? OR specialization LIKE ? OR location LIKE ? OR assigned_project LIKE ?)';
      params.push(term, term, term, term, term, term);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows, s3Configured: isS3Configured() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post(
  '/my-labours',
  upload.fields([
    { name: 'aadhaar_file', maxCount: 1 },
    { name: 'passbook_file', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const {
        name, contact_number, address, location, specialization,
        experience_years, daily_wage, assigned_project, kyc_verified, notes
      } = req.body;

      if (!name || !contact_number || !location || !specialization) {
        return res.status(400).json({ success: false, message: 'Name, contact number, location, and specialization are required.' });
      }

      const labourCode = `LBR-${Date.now().toString().slice(-6)}`;
      let aadhaarKey = '';
      let passbookKey = '';

      if (req.files?.aadhaar_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode, docType: 'aadhaar', file: req.files.aadhaar_file[0] });
        aadhaarKey = up.key;
      }
      if (req.files?.passbook_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode, docType: 'passbook', file: req.files.passbook_file[0] });
        passbookKey = up.key;
      }

      const verifiedFlag = kyc_verified === 'true' || kyc_verified === true || kyc_verified === '1' || kyc_verified === 1 ? 1 : 0;

      const [result] = await pool.query(
        `INSERT INTO my_labours
         (labour_code, source_type, name, contact_number, address, location, specialization,
          experience_years, daily_wage, assigned_project,
          aadhaar_s3_key, passbook_s3_key, kyc_verified, notes)
         VALUES (?, 'Direct Entry', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          labourCode,
          name,
          contact_number,
          address || '',
          location,
          specialization,
          Number(experience_years) || 0,
          Number(daily_wage) || 750,
          assigned_project || '',
          aadhaarKey,
          passbookKey,
          verifiedFlag,
          notes || ''
        ]
      );

      res.status(201).json({
        success: true,
        id: result.insertId,
        labour_code: labourCode,
        message: `Labour added to My Labours with ID ${labourCode}`
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.put(
  '/my-labours/:id',
  upload.fields([
    { name: 'aadhaar_file', maxCount: 1 },
    { name: 'passbook_file', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const [existingRows] = await pool.query('SELECT * FROM my_labours WHERE id = ?', [req.params.id]);
      if (existingRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Labour record not found.' });
      }
      const existing = existingRows[0];
      const labourCode = existing.labour_code;

      let aadhaarKey = existing.aadhaar_s3_key || '';
      let passbookKey = existing.passbook_s3_key || '';

      if (req.files?.aadhaar_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode, docType: 'aadhaar', file: req.files.aadhaar_file[0] });
        aadhaarKey = up.key;
      }
      if (req.files?.passbook_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode, docType: 'passbook', file: req.files.passbook_file[0] });
        passbookKey = up.key;
      }

      const {
        name, contact_number, address, location, specialization,
        experience_years, daily_wage, assigned_project, kyc_verified, status, notes
      } = req.body;

      const verifiedFlag =
        kyc_verified !== undefined
          ? (kyc_verified === 'true' || kyc_verified === true || kyc_verified === '1' || kyc_verified === 1 ? 1 : 0)
          : existing.kyc_verified;

      await pool.query(
        `UPDATE my_labours
         SET name = ?, contact_number = ?, address = ?, location = ?, specialization = ?,
             experience_years = ?, daily_wage = ?, assigned_project = ?,
             aadhaar_s3_key = ?, passbook_s3_key = ?,
             kyc_verified = ?, status = ?, notes = ?
         WHERE id = ?`,
        [
          name ?? existing.name,
          contact_number ?? existing.contact_number,
          address ?? existing.address,
          (location !== undefined ? location : existing.location) || 'General',
          (specialization !== undefined ? specialization : existing.specialization) || 'General Worker',
          experience_years !== undefined ? Number(experience_years) : existing.experience_years,
          daily_wage !== undefined ? Number(daily_wage) : existing.daily_wage,
          assigned_project ?? existing.assigned_project,
          aadhaarKey,
          passbookKey,
          verifiedFlag,
          status ?? existing.status,
          notes ?? existing.notes,
          req.params.id
        ]
      );

      res.json({ success: true, message: `Updated labour ${labourCode}` });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.get('/my-labours/:id/kyc-urls', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM my_labours WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Labour not found.' });
    }
    const worker = rows[0];
    const aadhaar = await getLabourKycAccessUrl(worker.aadhaar_s3_key, worker.id);
    const passbook = await getLabourKycAccessUrl(worker.passbook_s3_key, worker.id);
    res.json({
      success: true,
      labour_code: worker.labour_code,
      name: worker.name,
      aadhaar,
      passbook
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/my-labours/:id/kyc-file', async (req, res) => {
  try {
    const key = String(req.query.key || '');
    if (!key) return res.status(400).send('Missing document key');
    const filePath = resolveLocalKycPath(key);
    if (!fs.existsSync(filePath)) return res.status(404).send('File not found');
    res.sendFile(filePath);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

router.delete('/my-labours/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM my_labours WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Removed from My Labours.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ============================================================================
// MY MANAGERS (Site Managers, KYC Vault & Assigned Teams + Labours Rollup)
// ============================================================================
async function ensureManagerExperienceCol() {
  try {
    await pool.query("ALTER TABLE managers ADD COLUMN experience_years INT DEFAULT 0");
  } catch (_) {}
}

router.get('/managers', async (req, res) => {
  await ensureManagerExperienceCol();
  try {
    const { search, project } = req.query;
    let sql = 'SELECT * FROM managers WHERE 1=1';
    const params = [];
    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ' AND (manager_code LIKE ? OR name LIKE ? OR contact_number LIKE ? OR location LIKE ? OR assigned_project LIKE ?)';
      params.push(term, term, term, term, term);
    }
    if (project && String(project).trim()) {
      sql += ' AND assigned_project = ?';
      params.push(String(project).trim());
    }
    sql += ' ORDER BY created_at DESC';

    const [managers] = await pool.query(sql, params);
    const [labours] = await pool.query(
      'SELECT id, labour_code, name, contact_number, specialization, location, daily_wage, assigned_project, manager_id, kyc_verified, status FROM my_labours ORDER BY name ASC'
    );
    const [teams] = await pool.query(
      'SELECT id, contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, assigned_project, manager_id, team_members FROM labour_teams ORDER BY contractor_name ASC'
    );

    const enriched = managers.map((m) => {
      const assignedLabours = labours.filter((l) => Number(l.manager_id) === Number(m.id));
      const assignedTeams = teams.filter((t) => Number(t.manager_id) === Number(m.id));
      const singleWageCost = assignedLabours.reduce((sum, l) => sum + Number(l.daily_wage || 0), 0);
      const teamWageCost = assignedTeams.reduce(
        (sum, t) => sum + Number(t.daily_rate || 0) * Math.max(1, Number(t.available_labourers || 1)),
        0
      );
      const teamWorkersCount = assignedTeams.reduce((sum, t) => sum + Math.max(1, Number(t.available_labourers || 1)), 0);

      return {
        ...m,
        labours: assignedLabours,
        teams: assignedTeams,
        labour_count: assignedLabours.length,
        team_count: assignedTeams.length,
        total_headcount: assignedLabours.length + teamWorkersCount,
        daily_labour_cost: singleWageCost + teamWageCost
      };
    });

    res.json({
      success: true,
      data: enriched,
      allLabours: labours,
      allTeams: teams,
      s3Configured: isS3Configured()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

async function ensureManagersColumnsReady() {
try { await pool.query("ALTER TABLE managers MODIFY COLUMN location VARCHAR(255) NULL DEFAULT 'General'"); } catch (_) {}
try { await pool.query("ALTER TABLE managers ADD COLUMN experience_years INT DEFAULT 0"); } catch (_) {}
}

router.post(
'/managers',
upload.fields([
{ name: 'aadhaar_file', maxCount: 1 },
{ name: 'passbook_file', maxCount: 1 }
]),
async (req, res) => {
try {
  await ensureManagersColumnsReady();
      const {
        name, contact_number, email, address, location, specialization,
        monthly_salary, assigned_project, kyc_verified, status, notes,
        labour_ids, team_ids, sync_labour_project
      } = req.body;

      if (!name || !contact_number) {
        return res.status(400).json({ success: false, message: 'Name, mobile number, and location are required.' });
      }

      const [maxRows] = await pool.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM managers');
      const managerCode = `MGR-${1001 + Number(maxRows[0].maxId)}`;

      let aadhaarKey = '';
      let passbookKey = '';

      if (req.files?.aadhaar_file?.[0]) {
        const up = await safeUploadManagerKycDoc({ managerCode, docType: 'aadhaar', file: req.files.aadhaar_file[0] });
        aadhaarKey = up.key;
      }
      if (req.files?.passbook_file?.[0]) {
        const up = await safeUploadManagerKycDoc({ managerCode, docType: 'passbook', file: req.files.passbook_file[0] });
        passbookKey = up.key;
      }

      const verifiedFlag = kyc_verified === 'true' || kyc_verified === true || kyc_verified === '1' ? 1 : 0;

      const [result] = await pool.query(
        `INSERT INTO managers
         (manager_code, name, contact_number, email, address, location, specialization,
          monthly_salary, assigned_project, aadhaar_s3_key, passbook_s3_key, kyc_verified, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          managerCode,
          name,
          contact_number,
          email || '',
          address || '',
          (location && String(location).trim()) || (address && String(address).trim()) || 'General',
          specialization || 'Turnkey Site Supervisor',
          Number(monthly_salary) || 28000,
          assigned_project || '',
          aadhaarKey,
          passbookKey,
          verifiedFlag,
          status || 'Active',
          notes || ''
        ]
      );

      const newManagerId = result.insertId;
      let parsedLabourIds = [];
      let parsedTeamIds = [];
      try {
        parsedLabourIds = typeof labour_ids === 'string' ? JSON.parse(labour_ids) : Array.isArray(labour_ids) ? labour_ids : [];
      } catch (_) {}
      try {
        parsedTeamIds = typeof team_ids === 'string' ? JSON.parse(team_ids) : Array.isArray(team_ids) ? team_ids : [];
      } catch (_) {}

      const shouldSync = assigned_project && (sync_labour_project === 'true' || sync_labour_project === true);

      if (parsedLabourIds.length > 0) {
        await pool.query('UPDATE my_labours SET manager_id = ? WHERE id IN (?)', [newManagerId, parsedLabourIds]);
        if (shouldSync) {
          await pool.query('UPDATE my_labours SET assigned_project = ? WHERE id IN (?)', [assigned_project, parsedLabourIds]);
        }
      }

      if (parsedTeamIds.length > 0) {
        const mgrBookedLabel = `Booked by Manager - ${String(name || '').trim() || `Manager #${newManagerId}`}`;
        if (shouldSync) {
          await pool.query(
            "UPDATE labour_teams SET manager_id = ?, availability = 'Booked', assigned_project = ?, booked_by_label = ? WHERE id IN (?)",
            [newManagerId, assigned_project, mgrBookedLabel, parsedTeamIds]
          );
        } else {
          await pool.query(
            "UPDATE labour_teams SET manager_id = ?, availability = 'Booked', booked_by_label = ? WHERE id IN (?)",
            [newManagerId, mgrBookedLabel, parsedTeamIds]
          );
        }
      }

      res.status(201).json({ success: true, id: newManagerId, manager_code: managerCode, message: `Manager ${managerCode} added successfully.` });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.put(
  '/managers/:id',
  upload.fields([
    { name: 'aadhaar_file', maxCount: 1 },
    { name: 'passbook_file', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const [existingRows] = await pool.query('SELECT * FROM managers WHERE id = ?', [req.params.id]);
      if (existingRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Manager not found.' });
      }
      const existing = existingRows[0];
      const managerCode = existing.manager_code;

      let aadhaarKey = existing.aadhaar_s3_key || '';
      let passbookKey = existing.passbook_s3_key || '';

      if (req.files?.aadhaar_file?.[0]) {
        const up = await safeUploadManagerKycDoc({ managerCode, docType: 'aadhaar', file: req.files.aadhaar_file[0] });
        aadhaarKey = up.key;
      }
      if (req.files?.passbook_file?.[0]) {
        const up = await safeUploadManagerKycDoc({ managerCode, docType: 'passbook', file: req.files.passbook_file[0] });
        passbookKey = up.key;
      }

      const {
        name, contact_number, email, address, location, specialization,
        monthly_salary, assigned_project, kyc_verified, status, notes,
        labour_ids, team_ids, sync_labour_project
      } = req.body;

      const verifiedFlag =
        kyc_verified !== undefined
          ? (kyc_verified === 'true' || kyc_verified === true || kyc_verified === '1' ? 1 : 0)
          : existing.kyc_verified;

      const nextProject = assigned_project ?? existing.assigned_project;
      const shouldSync = nextProject && (sync_labour_project === 'true' || sync_labour_project === true);

      await pool.query(
        `UPDATE managers
         SET name = ?, contact_number = ?, email = ?, address = ?, location = ?, specialization = ?,
             monthly_salary = ?, assigned_project = ?, aadhaar_s3_key = ?, passbook_s3_key = ?,
             kyc_verified = ?, status = ?, notes = ?
         WHERE id = ?`,
        [
          name ?? existing.name,
          contact_number ?? existing.contact_number,
          email ?? existing.email,
          address ?? existing.address,
          (location !== undefined ? location : existing.location) || 'General',
          (specialization !== undefined ? specialization : existing.specialization) || 'General Worker',
          monthly_salary !== undefined ? Number(monthly_salary) : existing.monthly_salary,
          nextProject,
          aadhaarKey,
          passbookKey,
          verifiedFlag,
          status ?? existing.status,
          notes ?? existing.notes,
          req.params.id
        ]
      );

      if (labour_ids !== undefined) {
        let parsedLabourIds = [];
        try {
          parsedLabourIds = typeof labour_ids === 'string' ? JSON.parse(labour_ids) : Array.isArray(labour_ids) ? labour_ids : [];
        } catch (_) {}
        await pool.query('UPDATE my_labours SET manager_id = NULL WHERE manager_id = ?', [req.params.id]);
        if (parsedLabourIds.length > 0) {
          await pool.query('UPDATE my_labours SET manager_id = ? WHERE id IN (?)', [req.params.id, parsedLabourIds]);
          if (shouldSync) {
            await pool.query('UPDATE my_labours SET assigned_project = ? WHERE id IN (?)', [nextProject, parsedLabourIds]);
          }
        }
      }

      if (team_ids !== undefined) {
        let parsedTeamIds = [];
        try {
          parsedTeamIds = typeof team_ids === 'string' ? JSON.parse(team_ids) : Array.isArray(team_ids) ? team_ids : [];
        } catch (_) {}
        const mgrNameForLabel = String(name ?? existing.name ?? '').trim() || `Manager #${req.params.id}`;
        const mgrBookedLabel = `Booked by Manager - ${mgrNameForLabel}`;
        await pool.query(
          "UPDATE labour_teams SET manager_id = NULL, availability = CASE WHEN booked_by_label LIKE 'Booked by Manager - %' THEN 'Available' ELSE availability END, booked_by_label = CASE WHEN booked_by_label LIKE 'Booked by Manager - %' THEN NULL ELSE booked_by_label END WHERE manager_id = ?",
          [req.params.id]
        );
        if (parsedTeamIds.length > 0) {
          if (shouldSync) {
            await pool.query(
              "UPDATE labour_teams SET manager_id = ?, availability = 'Booked', assigned_project = ?, booked_by_label = ? WHERE id IN (?)",
              [req.params.id, nextProject, mgrBookedLabel, parsedTeamIds]
            );
          } else {
            await pool.query(
              "UPDATE labour_teams SET manager_id = ?, availability = 'Booked', booked_by_label = ? WHERE id IN (?)",
              [req.params.id, mgrBookedLabel, parsedTeamIds]
            );
          }
        }
      }

      res.json({ success: true, message: `Updated manager ${managerCode}` });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

router.get('/managers/:id/kyc-urls', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM managers WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Manager not found.' });
    const mgr = rows[0];
    const aadhaar = await getManagerKycAccessUrl(mgr.aadhaar_s3_key, mgr.id);
    const passbook = await getManagerKycAccessUrl(mgr.passbook_s3_key, mgr.id);
    res.json({ success: true, manager_code: mgr.manager_code, name: mgr.name, aadhaar, passbook });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/managers/:id/kyc-file', async (req, res) => {
  try {
    const key = String(req.query.key || '');
    if (!key) return res.status(400).json({ success: false, message: 'Missing file key.' });
    const filePath = resolveLocalKycPath(key);
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'File not found.' });
    res.sendFile(filePath);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/managers/:id', async (req, res) => {
  try {
    await pool.query('UPDATE my_labours SET manager_id = NULL WHERE manager_id = ?', [req.params.id]);
    await pool.query("UPDATE labour_teams SET manager_id = NULL, availability = CASE WHEN booked_by_label LIKE 'Booked by Manager - %' THEN 'Available' ELSE availability END, booked_by_label = CASE WHEN booked_by_label LIKE 'Booked by Manager - %' THEN NULL ELSE booked_by_label END WHERE manager_id = ?", [req.params.id]);
    await pool.query('DELETE FROM managers WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Manager removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


router.post('/managers/:id/assign-labours', async (req, res) => {
  try {
    const managerId = Number(req.params.id);
    const labourIds = Array.isArray(req.body?.labour_ids)
      ? req.body.labour_ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0)
      : [];
    const selectedTeamMembers = Array.isArray(req.body?.selected_team_members)
      ? req.body.selected_team_members
      : [];
    const projectName = String(req.body?.project_name ?? req.body?.assigned_project ?? '').trim();
    const dailyRate = Number(req.body?.daily_charge ?? req.body?.daily_rate) > 0
      ? Number(req.body?.daily_charge ?? req.body?.daily_rate)
      : 800;

    // Auto-ensure required columns exist
    try { await pool.query('ALTER TABLE my_labours ADD COLUMN manager_id INT NULL'); } catch (_) {}
    try { await pool.query('ALTER TABLE my_labours ADD COLUMN assigned_project VARCHAR(255) NULL'); } catch (_) {}
    try { await pool.query('ALTER TABLE managers ADD COLUMN assigned_project VARCHAR(255) NULL'); } catch (_) {}
    try { await pool.query('ALTER TABLE labour_teams ADD COLUMN manager_id INT NULL'); } catch (_) {}
    try { await pool.query('ALTER TABLE labour_teams ADD COLUMN assigned_project VARCHAR(255) NULL'); } catch (_) {}
    try { await pool.query('ALTER TABLE labour_teams ADD COLUMN team_members TEXT NULL'); } catch (_) {}

    const [mgrRows] = await pool.query('SELECT * FROM managers WHERE id = ?', [managerId]);
    if (mgrRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Manager not found.' });
    }
    const mgr = mgrRows[0];

    // Clear previous assignments for this manager
    await pool.query('UPDATE my_labours SET manager_id = NULL, assigned_project = NULL WHERE manager_id = ?', [managerId]);

    // Assign selected labours to this manager & project
    if (labourIds.length > 0) {
      await pool.query(
        'UPDATE my_labours SET manager_id = ?, assigned_project = ? WHERE id IN (?)',
        [managerId, projectName || null, labourIds]
      );
    }

    const [assignedRows] = await pool.query(
      'SELECT id, name, specialization, daily_wage, location, contact_number FROM my_labours WHERE manager_id = ? ORDER BY name ASC',
      [managerId]
    );

    const rosterFromDb = assignedRows.map((w) => ({
      name: w.name,
      role: w.specialization || 'Worker'
    }));

    const rosterFromTeams = selectedTeamMembers
      .map((m) => ({
        name: String(m?.name || '').trim(),
        role: String(m?.role || m?.specialization || 'Worker').trim()
      }))
      .filter((m) => m.name !== '');

    const roster = rosterFromDb.length > 0 ? rosterFromDb : rosterFromTeams;
    const requestedCount = Number(req.body?.total_labour_count ?? req.body?.available_labourers);
    const workerCount = requestedCount > 0 ? requestedCount : Math.max(roster.length, labourIds.length);

    const teamName = mgr.name;
    const location = String(req.body?.location || mgr.location || assignedRows[0]?.location || 'Pune').trim();
    const contact = mgr.contact_number || assignedRows[0]?.contact_number || '';
    const spec = assignedRows[0]?.specialization || roster[0]?.role || 'General Construction Labour';
    const effectiveProject = projectName || String(mgr.assigned_project || '').trim();
    const availability = effectiveProject ? 'Unavailable' : 'Available';

    await pool.query('UPDATE managers SET assigned_project = ? WHERE id = ?', [effectiveProject || null, managerId]);

    const [existingTeams] = await pool.query(
      'SELECT id FROM labour_teams WHERE manager_id = ? ORDER BY id ASC',
      [managerId]
    );

    if (existingTeams.length > 0) {
      await pool.query(
        `UPDATE labour_teams
         SET contractor_name = ?, contact_number = ?, location = ?, available_labourers = ?,
             specialization = ?, daily_rate = ?, availability = ?, assigned_project = ?, team_members = ?
         WHERE id = ?`,
        [teamName, contact, location, workerCount, spec, dailyRate, availability, effectiveProject, JSON.stringify(roster), existingTeams[0].id]
      );
    } else if (workerCount > 0 || roster.length > 0) {
      await pool.query(
        `INSERT INTO labour_teams
         (contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, assigned_project, manager_id, description, team_members)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          teamName,
          contact,
          location,
          Math.max(1, workerCount),
          spec,
          dailyRate,
          availability,
          effectiveProject,
          managerId,
          `Team managed by ${teamName}`,
          JSON.stringify(roster)
        ]
      );
    }

    res.json({
      success: true,
      message: `Assigned ${workerCount} labour(s) to ${teamName} (Total Rs.${workerCount * dailyRate}/day).`,
      data: { manager_id: managerId, team_name: teamName, assigned_labours: assignedRows }
    });
  }
  catch (err) {
    console.error('assign-labours error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
