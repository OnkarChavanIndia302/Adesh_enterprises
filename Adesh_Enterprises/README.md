# ADESH ENTERPRISES — Construction & Home Improvement Web Platform

**Tagline:** *Building Your Dreams With Quality & Trust.*

A production-ready, full-stack construction & home improvement web application featuring a public **Client Website** and a secure, full-featured **Owner/Admin Dashboard**.

---

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React Icons
- **Backend:** Node.js, Express.js, REST API, JWT Authentication, bcryptjs, Multer
- **Databases:**
  - **MySQL 8+**: Structured service requests, labour registrations/teams/bookings, building & contract work, quotations, notifications, status history, company settings, and admin users.
  - **MongoDB**: Rich project gallery metadata, architectural tags, timeline milestones, and before/after visual pairings.
- **Media Storage:** Cloudinary (with automatic local fallback in development mode if Cloudinary keys are omitted).

---

## Brand Identity
- **Primary Navy Blue:** `#14283F`
- **Construction Orange:** `#F28C28`
- **Pure White:** `#FFFFFF`
- **Light Grey Surface:** `#F4F6F8`

---

## Quick Start

### 1. Database Setup
1. **MySQL:** Execute `database/schema.sql` followed by `database/seed.sql` on your MySQL server.
2. **MongoDB:** Ensure MongoDB is running locally or via MongoDB Atlas (`MONGO_URI`).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Update .env with your MySQL, MongoDB, JWT, and Cloudinary credentials
npm install
npm run seed:admin   # Creates default owner account (admin@adeshenterprises.com / Admin@123)
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Key Routes
- **Client Website:** `/` (Home), `/about`, `/services`, `/services/labour`, `/services/building-construction`, `/services/contract-work`, `/services/painting`, `/services/light-fitting`, `/services/cctv`, `/services/renovation`, `/projects`, `/projects/:id`, `/quotation-lookup`, `/contact`
- **Owner Portal:** `/owner/login`, `/owner/dashboard`

See `INSTALLATION_GUIDE.md` and `DEPLOYMENT_GUIDE.md` for complete instructions.
