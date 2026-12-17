USE adesh_enterprises;

-- Seed Company Settings
INSERT INTO company_settings (
  id, company_name, tagline, phone_primary, phone_secondary, whatsapp_number,
  email, office_address, working_hours, years_experience, projects_completed, skilled_workers, happy_clients
) VALUES (
  1,
  'Adesh Enterprises',
  'Building Your Dreams With Quality & Trust.',
  '+91 98230 45120',
  '+91 94221 78900',
  '919823045120',
  'info@adeshenterprises.com',
  'Plot No. 14, Shree Arcade, Station Road, Maharashtra, India',
  'Mon - Sat: 9:00 AM - 7:00 PM',
  14,
  240,
  180,
  215
) ON DUPLICATE KEY UPDATE company_name = VALUES(company_name);

-- Seed Initial Labour Teams
INSERT INTO labour_teams (contractor_name, contact_number, location, available_labourers, specialization, daily_rate, availability, description) VALUES
('Ramesh Pawar & Crew', '+91 98231 11223', 'Pune & Pimpri-Chinchwad', 18, 'RCC & Masonry Work', 850.00, 'Available', 'Experienced structural masons, bar benders, and shuttering specialists.'),
('Suresh Jadhav Painting Squad', '+91 97654 33445', 'Mumbai & Navi Mumbai', 12, 'Interior & Exterior Painting', 750.00, 'Available', 'Royale texture, waterproofing, putty leveling, and exterior weather-shield specialists.'),
('Vikram Shinde Electricals', '+91 98500 66778', 'Nashik & Ahmednagar', 8, 'Electrical & Light Fitting', 900.00, 'Available', 'Concealed wiring, DB panel setup, chandelier & architectural LED installations.'),
('Mahesh Kadam Civil Helpers', '+91 99220 88990', 'Pune & Satara', 25, 'General Construction Helpers', 600.00, 'Partially Booked', 'Reliable excavation, material shifting, curing, and site support workforce.');

-- Seed Sample Completed Projects
INSERT INTO projects (project_name, location, work_type, description, days_taken, completion_date, cover_image_url, before_image_url, after_image_url, is_featured) VALUES
(
  'Shreeji Residency G+3 Apartment Complex',
  'Kothrud, Pune',
  'Whole Building Construction',
  'Complete turnkey RCC construction including foundation, brickwork, plumbing, concealed electrical, and luxury exterior elevation.',
  240,
  '2025-11-18',
  'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=80',
  TRUE
),
(
  'Deshmukh Villa Full Interior & Facade Makeover',
  'Baner, Pune',
  'Home Renovation',
  'Complete structural remodeling, modular kitchen civil work, Italian tile flooring, false ceiling lighting, and exterior textured painting.',
  65,
  '2026-01-22',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
  TRUE
),
(
  'Apex Logistics Hub 16-Cam IP CCTV & Lighting',
  'Chakan MIDC',
  'CCTV Camera Installation',
  'Industrial 4K night-vision IP CCTV surveillance grid with NVR rack setup and high-bay LED warehouse lighting.',
  14,
  '2026-02-10',
  'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=900&q=80',
  TRUE
);
