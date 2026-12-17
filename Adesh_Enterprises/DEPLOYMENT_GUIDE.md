# Deployment Guide — Adesh Enterprises

## Architecture Overview
- **Frontend:** Static SPA built with Vite (`npm run build` -> `frontend/dist`) deployable to Vercel, Netlify, AWS S3/CloudFront, or Nginx.
- **Backend:** Stateless Node.js/Express REST API deployable to Render, Railway, AWS EC2, or DigitalOcean App Platform.
- **Managed Databases:**
  - MySQL: AWS RDS, PlanetScale, Aiven, or DigitalOcean Managed MySQL.
  - MongoDB: MongoDB Atlas.
  - Media: Cloudinary CDN.

## 1. Backend Deployment
1. Set environment variables on your hosting provider:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `MONGO_URI`
   - `JWT_SECRET` (Use a 64-character cryptographic random string)
   - `JWT_EXPIRES_IN=1d`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `CORS_ORIGIN=https://your-production-domain.com`
2. Run `npm install --production` and `node src/scripts/seedAdmin.js` once to initialize the owner account.
3. Start server with `npm start` (or PM2: `pm2 start src/server.js --name adesh-api`).

## 2. Frontend Deployment
1. Set `VITE_API_URL=https://api.your-production-domain.com/api` in your frontend build environment.
2. Run `npm install && npm run build`.
3. Configure SPA fallback routing (`/* -> /index.html` with HTTP 200) so React Router paths like `/owner/dashboard` and `/projects/1` load cleanly on refresh.

## 3. Security Checklist
- Enforce HTTPS/TLS on both frontend and backend domains.
- Rotate default `Admin@123` password immediately.
- Restrict MySQL user privileges to `SELECT, INSERT, UPDATE, DELETE` on `adesh_enterprises`.
- Enable Cloudinary upload preset restrictions (image formats only, max 10MB).
