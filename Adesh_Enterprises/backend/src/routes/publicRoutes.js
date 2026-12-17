const express = require('express');
const multer = require('multer');
const { uploadLabourKycDoc } = require('../config/s3');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const { pool } = require('../config/mysql');
const ProjectGallery = require('../models/ProjectGallery');
const { generateRefCode, createNotification, logStatusHistory } = require('../utils/helpers');

const router = express.Router();

// GET /api/public/settings
router.get('/settings', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM company_settings WHERE id = 1');
    res.json({ success: true, data: rows[0] || {} });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/public/labour-teams (Public list of available labour contractors)
router.get('/labour-teams', async (req, res) => {
  try {
    const { specialization, location } = req.query;
    let sql = `
      SELECT lt.*, m.name AS manager_name, m.assigned_project AS manager_assigned_project
      FROM labour_teams lt
      LEFT JOIN managers m ON lt.manager_id = m.id
      WHERE COALESCE(lt.available_labourers, 0) > 0
        AND LOWER(TRIM(COALESCE(lt.availability, 'Available'))) NOT IN ('booked', 'already booked', 'unavailable', 'busy', 'assigned')
        AND TRIM(COALESCE(lt.assigned_project, '')) = ''
        AND TRIM(COALESCE(m.assigned_project, '')) = ''
        AND NOT EXISTS (
          SELECT 1 FROM projects p
          WHERE p.manager_id IS NOT NULL
            AND lt.manager_id IS NOT NULL
            AND p.manager_id = lt.manager_id
            AND LOWER(TRIM(COALESCE(p.project_status, 'Running'))) NOT IN ('completed', 'closed', 'cancelled')
        )
    `;
    const params = [];
    if (specialization) {
      sql += ' AND lt.specialization LIKE ?';
      params.push(`%${specialization}%`);
    }
    if (location) {
      sql += ' AND lt.location LIKE ?';
      params.push(`%${location}%`);
    }
    sql += ' ORDER BY lt.created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/labour/register (ADD LABOUR WITH KYC DOCUMENTS)
router.post(
  '/labour/register',
  upload.fields([
    { name: 'aadhaar_file', maxCount: 1 },
    { name: 'passbook_file', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const { name, contact_number, address, location, specialization, experience_years } = req.body;
      if (!name || !contact_number || !address || !location || !specialization) {
        return res.status(400).json({ success: false, message: 'All required fields must be provided.' });
      }
      const [result] = await pool.query(
        `INSERT INTO labour_registrations (name, contact_number, address, location, specialization, experience_years)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, contact_number, address, location, specialization, Number(experience_years) || 0]
      );

      const regId = result.insertId;
      const tempCode = `LBR-${1000 + Number(regId)}`;
      let aadhaarKey = '';
      let passbookKey = '';

      if (req.files?.aadhaar_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode: tempCode, docType: 'aadhaar', file: req.files.aadhaar_file[0] });
        aadhaarKey = up.key;
      }
      if (req.files?.passbook_file?.[0]) {
        const up = await uploadLabourKycDoc({ labourCode: tempCode, docType: 'passbook', file: req.files.passbook_file[0] });
        passbookKey = up.key;
      }

      if (aadhaarKey || passbookKey) {
        await pool.query(
          'UPDATE labour_registrations SET aadhaar_s3_key = ?, passbook_s3_key = ? WHERE id = ?',
          [aadhaarKey, passbookKey, regId]
        );
      }

      await logStatusHistory('labour_registrations', regId, null, 'Pending', 'Submitted via client portal');
      await createNotification(
        'New Labour Registration',
        `${name} (${specialization}, ${experience_years || 0} yrs exp) applied from ${location}.`,
        'labour_registrations',
        regId
      );
      res.status(201).json({
        success: true,
        message: 'Labour registration submitted successfully. Our team will verify and contact you.',
        id: regId
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// POST /api/public/labour/rent (TAKE LABOUR ON RENT)
router.post('/labour/rent', async (req, res) => {
  try {
    const { team_id, customer_name, phone, work_location, labour_count, work_type, start_date, duration_days } = req.body;
    if (!customer_name || !phone || !work_location || !labour_count || !work_type || !start_date || !duration_days) {
      return res.status(400).json({ success: false, message: 'Please fill in all labour booking fields.' });
    }
    const refCode = generateRefCode('LBR');
    const [result] = await pool.query(
      `INSERT INTO labour_requests (reference_code, team_id, customer_name, phone, work_location, labour_count, work_type, start_date, duration_days)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [refCode, team_id || null, customer_name, phone, work_location, Number(labour_count), work_type, start_date, Number(duration_days)]
    );
    await logStatusHistory('labour_requests', result.insertId, null, 'Pending', 'Labour booking submitted');
    await createNotification(
      'New Labour Rent Booking',
      `${customer_name} requested ${labour_count} workers for ${work_type} at ${work_location}.`,
      'labour_requests',
      result.insertId
    );
    res.status(201).json({
      success: true,
      reference_code: refCode,
      message: `Labour booking received! Reference ID: ${refCode}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/building-contracts (WHOLE BUILDING CONTRACT)
router.post('/building-contracts', async (req, res) => {
  try {
    const {
      contract_mode, name, contact, site_location, area_sqft,
      budget_with_material, budget_without_material, building_type,
      num_floors, start_date, additional_requirements
    } = req.body;

    if (!contract_mode || !name || !contact || !site_location || !area_sqft || !building_type || !start_date) {
      return res.status(400).json({ success: false, message: 'Please fill all mandatory building contract fields.' });
    }

    const refCode = generateRefCode('BLD');
    const [result] = await pool.query(
      `INSERT INTO building_contracts
       (reference_code, contract_mode, name, contact, site_location, area_sqft, budget_with_material, budget_without_material, building_type, num_floors, start_date, additional_requirements)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        refCode, contract_mode, name, contact, site_location, Number(area_sqft),
        budget_with_material ? Number(budget_with_material) : null,
        budget_without_material ? Number(budget_without_material) : null,
        building_type, Number(num_floors) || 1, start_date, additional_requirements || ''
      ]
    );
    await logStatusHistory('building_contracts', result.insertId, null, 'Pending', 'Building contract request created');
    await createNotification(
      'Whole Building Contract Enquiry',
      `${name} submitted a ${contract_mode} (${area_sqft} sq.ft) ${building_type} request at ${site_location}.`,
      'building_contracts',
      result.insertId
    );
    res.status(201).json({
      success: true,
      reference_code: refCode,
      message: `Building contract proposal received! Reference ID: ${refCode}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/contract-work (CONTRACT-BASED WORK)
router.post('/contract-work', async (req, res) => {
  try {
    const { name, contact, work_type, site_location, estimated_budget, description, expected_start_date } = req.body;
    if (!name || !contact || !work_type || !site_location || !estimated_budget || !description || !expected_start_date) {
      return res.status(400).json({ success: false, message: 'All contract-based work fields are required.' });
    }
    const refCode = generateRefCode('CNT');
    const [result] = await pool.query(
      `INSERT INTO contract_work_requests (reference_code, name, contact, work_type, site_location, estimated_budget, description, expected_start_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [refCode, name, contact, work_type, site_location, Number(estimated_budget), description, expected_start_date]
    );
    await logStatusHistory('contract_work_requests', result.insertId, null, 'Pending', 'Contract work request submitted');
    await createNotification(
      'Contract-Based Work Request',
      `${name} requested ${work_type} contract at ${site_location} (Est. ₹${estimated_budget}).`,
      'contract_work_requests',
      result.insertId
    );
    res.status(201).json({
      success: true,
      reference_code: refCode,
      message: `Contract work request submitted! Reference ID: ${refCode}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/service-requests (Painting, Light Fitting, CCTV, Renovation)
router.post('/service-requests', async (req, res) => {
  try {
    const {
      service_category, customer_name, contact_number, site_location,
      property_type, area_or_units, estimated_budget, preferred_date, details
    } = req.body;

    if (!service_category || !customer_name || !contact_number || !site_location || !details) {
      return res.status(400).json({ success: false, message: 'Please fill in all required service details.' });
    }

    const refCode = generateRefCode('SRV');
    const [result] = await pool.query(
      `INSERT INTO service_requests
       (reference_code, service_category, customer_name, contact_number, site_location, property_type, area_or_units, estimated_budget, preferred_date, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        refCode, service_category, customer_name, contact_number, site_location,
        property_type || '', area_or_units || '',
        estimated_budget ? Number(estimated_budget) : null,
        preferred_date || null, details
      ]
    );
    await logStatusHistory('service_requests', result.insertId, null, 'Pending', `${service_category} request submitted`);
    await createNotification(
      `New ${service_category} Request`,
      `${customer_name} requested ${service_category} at ${site_location}.`,
      'service_requests',
      result.insertId
    );
    res.status(201).json({
      success: true,
      reference_code: refCode,
      message: `${service_category} request submitted! Reference ID: ${refCode}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/contact (CONTACT US)
router.post('/contact', async (req, res) => {
  try {
    const { name, email, contact_number, location, motive, message } = req.body;
    if (!name || !contact_number || !location || !motive || !message) {
      return res.status(400).json({ success: false, message: 'Name, contact number, location, motive, and message are required.' });
    }
    const [result] = await pool.query(
      `INSERT INTO contact_enquiries (name, email, contact_number, location, motive, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email || '', contact_number, location, motive, message]
    );
    await logStatusHistory('contact_enquiries', result.insertId, null, 'Pending', 'Contact enquiry submitted');
    await createNotification(
      'New Contact Enquiry',
      `${name} (${motive}) from ${location}: "${message.slice(0, 60)}..."`,
      'contact_enquiries',
      result.insertId
    );
    res.status(201).json({
      success: true,
      message: 'Thank you for contacting Adesh Enterprises! We will get back to you shortly.'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/public/projects (Dynamic project gallery from MySQL + MongoDB metadata)
router.get('/projects', async (req, res) => {
  try {
    const { work_type, search } = req.query;
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = [];
    if (work_type && work_type !== 'All') {
      sql += ' AND work_type = ?';
      params.push(work_type);
    }
    if (search) {
      sql += ' AND (project_name LIKE ? OR location LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY completion_date DESC, created_at DESC';
    const [projects] = await pool.query(sql, params);

    // Enrich with MongoDB gallery metadata if available
    let galleryMap = {};
    try {
      const galleries = await ProjectGallery.find({
        mysqlProjectId: { $in: projects.map((p) => p.id) }
      }).lean();
      galleries.forEach((g) => {
        galleryMap[g.mysqlProjectId] = g;
      });
    } catch (_) {
      // Graceful fallback if MongoDB is temporarily unreachable
    }

    const enriched = projects.map((p) => ({
      ...p,
      gallery: galleryMap[p.id] || {
        photos: [{ url: p.cover_image_url, stage: 'Showcase', caption: p.project_name }],
        architecturalTags: [p.work_type],
        materialsUsed: [],
        highlights: []
      }
    }));

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/public/projects/:id
router.get('/projects/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = rows[0];
    let gallery = null;
    try {
      gallery = await ProjectGallery.findOne({ mysqlProjectId: project.id }).lean();
    } catch (_) {}

    if (!gallery) {
      gallery = {
        photos: [
          { url: project.cover_image_url, stage: 'Showcase', caption: project.project_name }
        ],
        beforePhoto: { url: project.before_image_url || '' },
        afterPhoto: { url: project.after_image_url || '' },
        architecturalTags: [project.work_type],
        materialsUsed: ['OPC 53 Grade Cement', 'Fe-550D TMT Steel', 'Premium Weatherproof Finish'],
        highlights: ['On-schedule delivery', 'Strict quality inspection at every milestone']
      };
    }

    res.json({ success: true, data: { ...project, gallery } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/public/quotations/verify (Customer secure access to their own quotation)
router.post('/quotations/verify', async (req, res) => {
  try {
    const { quotation_code, access_pin, customer_phone } = req.body;
    if (!quotation_code || (!access_pin && !customer_phone)) {
      return res.status(400).json({
        success: false,
        message: 'Provide your Quotation Code along with your Access PIN or registered Phone Number.'
      });
    }

    const [rows] = await pool.query('SELECT * FROM quotations WHERE quotation_code = ? LIMIT 1', [
      quotation_code.trim().toUpperCase()
    ]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Quotation not found.' });
    }

    const quote = rows[0];
    const pinMatches = access_pin && quote.access_pin === access_pin.trim();
    const phoneClean = (customer_phone || '').replace(/\D/g, '').slice(-10);
    const dbPhoneClean = (quote.customer_phone || '').replace(/\D/g, '').slice(-10);
    const phoneMatches = phoneClean.length >= 8 && phoneClean === dbPhoneClean;

    if (!pinMatches && !phoneMatches) {
      return res.status(403).json({ success: false, message: 'Verification failed. Invalid PIN or phone number.' });
    }

    res.json({ success: true, data: quote });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/public/quotations/:code/respond (Customer accepts or rejects a quotation)
router.put('/quotations/:code/respond', async (req, res) => {
  try {
    const { access_pin, decision } = req.body;
    if (!['Accepted', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be Accepted or Rejected.' });
    }
    const [rows] = await pool.query('SELECT * FROM quotations WHERE quotation_code = ?', [
      req.params.code.trim().toUpperCase()
    ]);
    if (rows.length === 0 || rows[0].access_pin !== (access_pin || '').trim()) {
      return res.status(403).json({ success: false, message: 'Unauthorized quotation response.' });
    }
    await pool.query('UPDATE quotations SET status = ? WHERE id = ?', [decision, rows[0].id]);
    await createNotification(
      `Quotation ${decision}`,
      `Customer ${rows[0].customer_name} marked quotation ${rows[0].quotation_code} as ${decision}.`,
      'quotations',
      rows[0].id
    );
    res.json({ success: true, message: `Quotation ${decision.toLowerCase()} successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

