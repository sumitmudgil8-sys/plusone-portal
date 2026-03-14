# The Plus One Co. — Secure Companion Portal

A production-ready secure web application for a premium companion introduction service. Features temporary viewing sessions, image protection with tap-to-reveal, dynamic watermarking, and full analytics.

---

## Architecture

```
plusone/
├── backend/          # Express.js + TypeScript API
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/   # Auth, rate limiting
│   │   ├── routes/       # API routes
│   │   ├── services/     # JWT, S3
│   │   └── index.ts      # Entry point
│   └── prisma/
│       ├── schema.prisma
│       └── seed.ts
└── frontend/         # Next.js 14 App Router
    └── src/
        ├── app/
        │   ├── admin/        # Admin dashboard
        │   └── session/      # Client portal
        ├── components/
        │   └── client/       # Protected image, timer, cards
        ├── lib/              # API client
        └── types/            # TypeScript types
```

---

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- AWS S3 bucket (for image storage)
- npm or yarn

---

## Local Setup

### 1. Clone and install

```bash
git clone <repo>
cd plusone

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Configure backend environment

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/plusone_db"
JWT_SECRET="your-random-32-char-secret"
ADMIN_JWT_SECRET="your-random-32-char-admin-secret"
AWS_ACCESS_KEY_ID="your-aws-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="your-bucket-name"
PORT=4000
FRONTEND_URL="http://localhost:3000"
ADMIN_EMAIL="admin@theplusone.co"
ADMIN_PASSWORD="your-secure-password"
```

### 3. Configure frontend environment

```bash
cd frontend
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 4. Set up database

```bash
cd backend

# Create database
createdb plusone_db

# Run migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Seed admin user
npx ts-node prisma/seed.ts
```

### 5. Set up AWS S3

1. Create an S3 bucket in AWS Console
2. Set bucket policy to **private** (no public access)
3. Create IAM user with S3 permissions:
   ```json
   {
     "Effect": "Allow",
     "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
     "Resource": "arn:aws:s3:::your-bucket-name/*"
   }
   ```
4. Copy Access Key ID and Secret to `.env`

### 6. Run development servers

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# API running on http://localhost:4000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App running on http://localhost:3000
```

### 7. Access the app

- **Admin Dashboard:** http://localhost:3000/admin/login
  - Email: `admin@theplusone.co` (or your ADMIN_EMAIL)
  - Password: (your ADMIN_PASSWORD)

- **Client Session:** http://localhost:3000/session/{SESSION_CODE}

---

## User Flow

1. Admin logs into dashboard
2. Admin creates companion profiles (with photos uploaded to S3)
3. Admin creates a client session — selects client name, phone, profiles to share
4. System generates a session link (e.g., `/session/AB12CD34`)
5. Admin sends the link to the client
6. Client opens link, enters their phone number
7. 15-minute countdown begins
8. Client browses blurred profile cards — holds to reveal images
9. Session expires automatically; admin sees full analytics

---

## Security Features

| Feature | Implementation |
|---|---|
| Image protection | Streamed via backend, never exposed as public S3 URLs |
| Session binding | IP address + browser fingerprint stored at session start |
| JWT tokens | Short-lived session tokens (20min) + admin tokens (8h) |
| Rate limiting | Global 200 req/15min + auth endpoints 10 req/15min |
| Blur + tap-to-reveal | CSS blur filter, removed only on mousedown/touchstart |
| Dynamic watermark | Canvas overlay with client name, phone, date |
| Right-click disabled | contextmenu event suppressed on client pages |
| Helmet headers | HSTS, XSS protection, content type sniffing prevention |

---

## Deployment

### Backend — Railway or Render

1. Push backend to GitHub
2. Connect to Railway/Render
3. Add all environment variables from `.env`
4. Set build command: `npm run build`
5. Set start command: `npm start`
6. Run migrations: `npx prisma migrate deploy`

### Frontend — Vercel

1. Push frontend to GitHub
2. Import to Vercel
3. Add environment variable: `NEXT_PUBLIC_API_URL=https://your-backend.railway.app`
4. Deploy

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/admin/login` | None | Admin login |
| POST | `/api/session/:code/verify` | None | Client phone verification |
| GET | `/api/session/:code/profiles` | Session | Get allowed profiles |
| POST | `/api/session/track/view` | Session | Track profile view |
| POST | `/api/session/track/reveal` | Session | Track image reveal |
| GET | `/api/images/:imageId` | Session | Serve protected image |
| GET | `/api/admin/profiles` | Admin | List all profiles |
| POST | `/api/admin/profiles` | Admin | Create profile |
| PUT | `/api/admin/profiles/:id` | Admin | Update profile |
| DELETE | `/api/admin/profiles/:id` | Admin | Delete profile |
| GET | `/api/admin/sessions` | Admin | List all sessions |
| POST | `/api/admin/sessions` | Admin | Create session |
| PATCH | `/api/admin/sessions/:id/revoke` | Admin | Revoke session |
| PATCH | `/api/admin/sessions/:id/extend` | Admin | Extend session |
| DELETE | `/api/admin/sessions/:id` | Admin | Delete session |
| GET | `/api/admin/analytics/session/:id` | Admin | Session analytics |

---

## Database Schema

```
Admin        — Admin accounts
Client       — Client records (name + phone)
Session      — Viewing sessions with expiry, fingerprint
SessionProfile — Which profiles are in which session
Profile      — Companion profiles
ProfileImage — S3-backed images per profile
ViewLog      — Profile view counts + duration per session
ImageViewLog — Image reveal counts + duration per session
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Session token signing secret |
| `ADMIN_JWT_SECRET` | ✅ | Admin token signing secret |
| `AWS_ACCESS_KEY_ID` | ✅ | AWS credentials |
| `AWS_SECRET_ACCESS_KEY` | ✅ | AWS credentials |
| `AWS_REGION` | ✅ | S3 bucket region |
| `AWS_S3_BUCKET` | ✅ | S3 bucket name |
| `FRONTEND_URL` | ✅ | Frontend URL (for CORS) |
| `PORT` | ✅ | Backend port (default 4000) |
| `ADMIN_EMAIL` | Seed only | Initial admin email |
| `ADMIN_PASSWORD` | Seed only | Initial admin password |
| `NEXT_PUBLIC_API_URL` | ✅ (frontend) | Backend API URL |

---

## Tech Stack

- **Frontend:** Next.js 14, React, TailwindCSS, TypeScript
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** PostgreSQL + Prisma ORM
- **Storage:** AWS S3 (private bucket)
- **Auth:** JWT (jsonwebtoken)
- **Security:** Helmet, express-rate-limit, bcryptjs

---

*The Plus One Co. — Premium Companion Introduction Service*
