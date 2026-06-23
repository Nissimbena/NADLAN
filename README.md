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
