# Installation Guide — Adesh Enterprises

## Prerequisites
- **Node.js** v18.0 or higher (`node -v`)
- **MySQL Server** v8.0 or higher
- **MongoDB** v6.0 or higher (Local or MongoDB Atlas)
- **Cloudinary Account** (Free tier works out of the box)

## Step 1: Extract the Archive
Unzip `Adesh_Enterprises_FullStack_Website.zip` and navigate into `Adesh_Enterprises/`.

## Step 2: Configure MySQL Database
1. Log into MySQL:
   ```bash
   mysql -u root -p
   ```
2. Run the schema and seed scripts:
   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```
   This creates the `adesh_enterprises` database along with all 13 relational tables, foreign keys, indexes, and initial sample data.

## Step 3: Configure & Start Backend
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` and provide:
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=adesh_enterprises`
- `MONGO_URI=mongodb://127.0.0.1:27017/adesh_enterprises`
- `JWT_SECRET=your_super_secure_random_secret_key`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

Install dependencies and seed the initial Owner account:
```bash
npm install
npm run seed:admin
npm run dev
```
The API server runs on `http://localhost:5000`.

## Step 4: Configure & Start Frontend
```bash
cd ../frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Default Owner Credentials
- **Login URL:** `http://localhost:5173/owner/login`
- **Email:** `admin@adeshenterprises.com`
- **Password:** `Admin@123`
*(Change this password immediately in production.)*
