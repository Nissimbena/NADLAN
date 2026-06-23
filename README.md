# NADLAN

New standalone project with:

- `frontend`: React + Vite + TypeScript
- `backend`: Node.js + Express + TypeScript
- No database yet (DB phase will be added later)

## 1) Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

## 2) Run backend

```bash
cd backend
npm run dev
```

Backend runs on: `http://localhost:8001`

## 3) Run frontend

```bash
cd frontend
npm run dev
```

Frontend runs on: `http://localhost:5174`

The frontend proxies `/api/*` to backend (`http://localhost:8001`).

## Product Direction (Updated)

The official direction is now:

**Smart platform for matching real-estate investment deals based on personal financial profile**.

Initial sketch document:

- `docs/product-sketch-he.md`

## Current Development Status

- Financial-profile onboarding UI is implemented.
- Match scoring engine (V0) is implemented on backend with in-memory mock deals.
- Opportunities dashboard is implemented and connected end-to-end.

## Current endpoints (MVP V0)

- `GET /api/health`
- `GET /api`
- `POST /api/profiles/evaluate`
- `GET /api/deals/matches`
- `GET /api/deals/:id`

## Next Step

Review `docs/product-sketch-he.md`, then continue to next phase:

1. Replace mock deals with external source integration
2. Add persistent DB for profiles/deals/matches
3. Improve mortgage assumptions and risk model

## Get a live shareable app link

To open the app from a public URL (not just GitHub code), deploy backend + frontend:

### Option 0 (100% free): GitHub Pages demo link

This repository includes an automated GitHub Pages deployment for the frontend with demo/mock data.

Expected app URL:

- `https://nissimbena.github.io/NADLAN/`

Setup once in GitHub:

1. Open repository `Settings` -> `Pages`
2. Under `Build and deployment`, set `Source` to `GitHub Actions`
3. Push to `main` (or run the workflow manually from `Actions`)

After deploy completes, the link above opens the app directly.

### Option A (recommended): Render (backend) + Vercel (frontend)

1. Deploy backend to Render:
   - New `Web Service` from this GitHub repo.
   - Root directory: `backend`
   - Build command: `npm install && npm run build`
   - Start command: `npm run start`
   - After deploy, copy backend URL (example: `https://nadlan-backend.onrender.com`).

2. Deploy frontend to Vercel:
   - New project from this GitHub repo.
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Add environment variable:
     - `VITE_API_BASE_URL=<your-render-backend-url>`
   - Redeploy.

3. Your Vercel URL is the shareable app link.

### Local env example (frontend)

See `frontend/.env.example` for `VITE_API_BASE_URL` usage.
