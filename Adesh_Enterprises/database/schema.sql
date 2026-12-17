-- ============================================================================
-- ADESH ENTERPRISES - MYSQL DATABASE SCHEMA (v1.0)
-- "Building Your Dreams With Quality & Trust."
-- ============================================================================

CREATE DATABASE IF NOT EXISTS adesh_enterprises
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE adesh_enterprises;

-- 1. Admin Users (No public registration)
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'manager') NOT NULL DEFAULT 'owner',
  phone VARCHAR(30),
  last_login DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_admin_email (email)
) ENGINE=InnoDB;

-- 2. Labour Registrations (Workers/Contractors applying to join)
CREATE TABLE IF NOT EXISTS labour_registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  location VARCHAR(150) NOT NULL,
  specialization VARCHAR(100) NOT NULL,
  experience_years INT NOT NULL DEFAULT 0,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_labour_reg_status (status),
  INDEX idx_labour_reg_spec (specialization)
) ENGINE=InnoDB;

-- 3. Labour Teams (Available contractors/teams listed for rent)
CREATE TABLE IF NOT EXISTS labour_teams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contractor_name VARCHAR(120) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  location VARCHAR(150) NOT NULL,
  available_labourers INT NOT NULL DEFAULT 1,
  specialization VARCHAR(100) NOT NULL,
  daily_rate DECIMAL(10, 2) NOT NULL,
  availability ENUM('Available', 'Partially Booked', 'Unavailable') NOT NULL DEFAULT 'Available',
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_team_avail (availability),
  INDEX idx_team_spec (specialization)
) ENGINE=InnoDB;

-- 4. Labour Requests (Customers renting labour)
CREATE TABLE IF NOT EXISTS labour_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  team_id INT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  work_location VARCHAR(200) NOT NULL,
  labour_count INT NOT NULL DEFAULT 1,
  work_type VARCHAR(120) NOT NULL,
  start_date DATE NOT NULL,
  duration_days INT NOT NULL DEFAULT 1,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_labour_req_team FOREIGN KEY (team_id) REFERENCES labour_teams(id) ON DELETE SET NULL,
  INDEX idx_labour_req_status (status),
  INDEX idx_labour_req_phone (phone)
) ENGINE=InnoDB;

-- 5. Whole Building Contracts
CREATE TABLE IF NOT EXISTS building_contracts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  contract_mode ENUM('With Material', 'Without Material') NOT NULL,
  name VARCHAR(120) NOT NULL,
  contact VARCHAR(30) NOT NULL,
  site_location VARCHAR(200) NOT NULL,
  area_sqft DECIMAL(12, 2) NOT NULL,
  budget_with_material DECIMAL(14, 2) NULL,
  budget_without_material DECIMAL(14, 2) NULL,
  building_type VARCHAR(100) NOT NULL,
  num_floors INT NOT NULL DEFAULT 1,
  start_date DATE NOT NULL,
  additional_requirements TEXT NULL,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_building_status (status),
  INDEX idx_building_contact (contact)
) ENGINE=InnoDB;

-- 6. Contract-Based Work Requests
CREATE TABLE IF NOT EXISTS contract_work_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  contact VARCHAR(30) NOT NULL,
  work_type VARCHAR(120) NOT NULL,
  site_location VARCHAR(200) NOT NULL,
  estimated_budget DECIMAL(14, 2) NOT NULL,
  description TEXT NOT NULL,
  expected_start_date DATE NOT NULL,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contract_work_status (status)
) ENGINE=InnoDB;

-- 7. Other Service Requests (Painting, Electrical/Lighting, CCTV, Renovation)
CREATE TABLE IF NOT EXISTS service_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  service_category ENUM('Home Painting', 'Light Fitting', 'CCTV Camera Installation', 'Home Renovation') NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  site_location VARCHAR(200) NOT NULL,
  property_type VARCHAR(100) NULL,
  area_or_units VARCHAR(100) NULL,
  estimated_budget DECIMAL(14, 2) NULL,
  preferred_date DATE NULL,
  details TEXT NOT NULL,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_service_cat (service_category),
  INDEX idx_service_status (status)
) ENGINE=InnoDB;

-- 8. Contact Enquiries
CREATE TABLE IF NOT EXISTS contact_enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NULL,
  contact_number VARCHAR(30) NOT NULL,
  location VARCHAR(150) NOT NULL,
  motive VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('Pending', 'Under Review', 'Accepted', 'Rejected', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_enquiry_status (status)
) ENGINE=InnoDB;

-- 9. Completed Projects (Structured record linked to MongoDB gallery metadata)
CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_name VARCHAR(180) NOT NULL,
  location VARCHAR(180) NOT NULL,
  work_type VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  days_taken INT NOT NULL DEFAULT 30,
  completion_date DATE NOT NULL,
  cover_image_url TEXT NOT NULL,
  before_image_url TEXT NULL,
  after_image_url TEXT NULL,
  mongo_gallery_id VARCHAR(64) NULL,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_project_work_type (work_type),
  INDEX idx_project_featured (is_featured)
) ENGINE=InnoDB;

-- 10. Quotations (Secure customer access via quotation_code + customer_phone)
CREATE TABLE IF NOT EXISTS quotations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quotation_code VARCHAR(32) NOT NULL UNIQUE,
  access_pin VARCHAR(12) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  customer_email VARCHAR(160) NULL,
  site_location VARCHAR(200) NOT NULL,
  related_request_type VARCHAR(80) NULL,
  related_request_id INT NULL,
  work_details TEXT NOT NULL,
  labour_charges DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  material_charges DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_estimated_cost DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  validity_date DATE NOT NULL,
  terms_and_conditions TEXT NOT NULL,
  status ENUM('Draft', 'Sent', 'Accepted', 'Rejected', 'Expired') NOT NULL DEFAULT 'Sent',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_quote_admin FOREIGN KEY (created_by) REFERENCES admin_users(id) ON DELETE SET NULL,
  INDEX idx_quote_code (quotation_code),
  INDEX idx_quote_phone (customer_phone)
) ENGINE=InnoDB;

-- 11. Notifications (Admin Dashboard Alerts)
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  reference_id INT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_read (is_read)
) ENGINE=InnoDB;

-- 12. Company Settings (Dynamic website contact, stats, and branding info)
CREATE TABLE IF NOT EXISTS company_settings (
  id INT PRIMARY KEY DEFAULT 1,
  company_name VARCHAR(150) NOT NULL DEFAULT 'Adesh Enterprises',
  tagline VARCHAR(255) NOT NULL DEFAULT 'Building Your Dreams With Quality & Trust.',
  phone_primary VARCHAR(30) NOT NULL DEFAULT '+91 98230 45120',
  phone_secondary VARCHAR(30) NOT NULL DEFAULT '+91 94221 78900',
  whatsapp_number VARCHAR(30) NOT NULL DEFAULT '919823045120',
  email VARCHAR(160) NOT NULL DEFAULT 'contact@adeshenterprises.com',
  office_address TEXT NOT NULL,
  working_hours VARCHAR(120) NOT NULL DEFAULT 'Mon - Sat: 9:00 AM - 7:00 PM',
  years_experience INT NOT NULL DEFAULT 14,
  projects_completed INT NOT NULL DEFAULT 240,
  skilled_workers INT NOT NULL DEFAULT 180,
  happy_clients INT NOT NULL DEFAULT 215,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 13. Request Status History (Audit trail for all status updates)
CREATE TABLE IF NOT EXISTS request_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NOT NULL,
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  remarks TEXT NULL,
  changed_by INT NULL,
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_admin FOREIGN KEY (changed_by) REFERENCES admin_users(id) ON DELETE SET NULL,
  INDEX idx_history_entity (entity_type, entity_id)
) ENGINE=InnoDB;
