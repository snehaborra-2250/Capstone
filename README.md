# BarCodeX — Smart Barcode & QR Code Generator and Management System

BarCodeX is a full-stack SaaS web application for generating, customizing, exporting, and managing traditional linear barcodes (`CODE128`, `CODE39`, `EAN13`, `UPC`, `ITF`) and multi-format QR codes (URLs, plain text, hosted images, email, phone, and vCard contacts) with server-enforced 1, 7, and 30-day expiration links.

---

## Project Structure

```text
BarCodeX/
├── backend/
│   ├── config/
│   │   ├── cloudinary.ts       # Cloudinary uploader & safe local media fallback
│   │   └── db.ts               # MongoDB Atlas Mongoose connection
│   ├── controllers/
│   │   ├── authController.ts   # Register, login, logout, profile, password
│   │   ├── codeController.ts   # CRUD, dashboard stats, image upload
│   │   └── publicController.ts # Public link verification & expiry enforcement
│   ├── middleware/
│   │   ├── auth.ts             # JWT verification (Bearer + partitioned HttpOnly cookie)
│   │   ├── errorHandler.ts     # Centralized error responses
│   │   └── rateLimit.ts        # Express rate limiters
│   ├── models/
│   │   ├── Code.ts             # Mongoose Code schema & indexes
│   │   └── User.ts             # Mongoose User schema & indexes
│   ├── routes/
│   │   ├── authRoutes.ts
│   │   ├── codeRoutes.ts
│   │   └── publicRoutes.ts
│   ├── utils/
│   │   ├── dataStore.ts        # Unified Mongoose / local fallback persistence layer
│   │   ├── expiry.ts           # Expiry computation & timestamp enforcement
│   │   └── validation.ts       # Symbology, URL, & image magic-byte validation
│   └── app.ts                  # Express application setup
├── frontend/
│   └── src/
│       ├── components/         # BarcodePreview, QRPreview, DashboardLayout, Logo
│       ├── context/            # AuthContext
│       ├── pages/              # Landing, Auth, Overview, Barcode Studio, QR Studio, My Codes, Account, Public View
│       ├── types/              # Shared TypeScript definitions
│       ├── utils/              # API client & PNG/SVG/PDF exporters
│       └── App.tsx             # Client-side router
├── src/                        # Vite entry shims
├── server.ts                   # Express + Vite unified server (port 3000)
├── .env.example
└── package.json
```

---

## VS Code Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
3. **Run in development mode (Express API + Vite HMR/middleware on port 3000):**
   ```bash
   npm run dev
   ```
4. **Build for production:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

## MongoDB Atlas Configuration

1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your deployment IP (or `0.0.0.0/0` for cloud hosts).
4. Copy the connection string (`mongodb+srv://...`) into `.env` as `MONGODB_URI`.
5. Set a strong random `JWT_SECRET` in `.env`.

> When `MONGODB_URI` is present, BarCodeX connects directly via Mongoose using indexed `User` and `Code` collections. When unset during local evaluation, the server falls back to `.data/barcodex-db.json` so every REST route, hash, and expiry rule remains testable.

---

## Cloudinary Configuration

1. Create a free account at [Cloudinary](https://cloudinary.com/).
2. Copy **Cloud Name**, **API Key**, and **API Secret** from the Cloudinary Dashboard.
3. Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `.env`.

> Uploaded QR target images are validated by MIME type, 5 MB size cap, and binary magic bytes (`PNG`, `JPG`, `WEBP`). Expired or deleted codes stop exposing the hosted image URL through `/api/public/:publicId`. Note that expiration disables the hosted verification link on the server; previously downloaded static PNG/SVG/PDF files remain local copies.

---

## API Testing Examples (`curl`)

### 1. Register & Capture JWT
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex Rivera","email":"alex@example.com","password":"Password123!"}'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@example.com","password":"Password123!"}'
```

### 3. Create a Barcode (`CODE128`, 7-day expiry)
```bash
curl -X POST http://localhost:3000/api/codes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -d '{
    "title": "Warehouse Box #42",
    "codeCategory": "barcode",
    "inputType": "text",
    "format": "CODE128",
    "content": "WH-2026-0042",
    "expiresInDays": 7
  }'
```

### 4. Fetch User Codes & Dashboard Stats
```bash
curl http://localhost:3000/api/codes -H "Authorization: Bearer <YOUR_TOKEN>"
curl http://localhost:3000/api/dashboard/stats -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 5. Public Verification & Deletion
```bash
curl http://localhost:3000/api/public/<PUBLIC_ID>
curl -X DELETE http://localhost:3000/api/codes/<CODE_ID> -H "Authorization: Bearer <YOUR_TOKEN>"
```

---

## Deployment Guide

- **Unified Full-Stack Deployment (Render / Railway / Cloud Run / Fly.io):**
  1. Set environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `APP_URL`, `NODE_ENV=production`).
  2. Build Command: `npm install && npm run build`
  3. Start Command: `npx tsx server.ts` (or `npm start` on Node 22+ with TypeScript support).
- **Split Frontend (Vercel) + Backend (Render):**
  - Deploy `backend/` + `server.ts` on Render with `CORS_ORIGIN=https://your-vercel-domain.vercel.app`.
  - Deploy the Vite frontend on Vercel (`npm run build`, output `dist/`) with API proxy rewrites in `vercel.json` pointing `/api/*` to your Render backend URL.
