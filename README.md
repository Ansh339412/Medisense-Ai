# MediSense AI

**MediSense AI** is a health-information and symptom-assessment platform that helps people understand reported symptoms, recognize potential emergency warning signs, prepare for healthcare consultations, and discover nearby healthcare facilities.

**Production Deployment (Vercel):** https://medisense-ai-two.vercel.app/

> **Medical Disclaimer:** MediSense AI is NOT a doctor, diagnostic authority, clinically validated medical device, or emergency response service. All safety and urgency rules are marked **Pending Clinical Approval** and require qualified clinical review before clinical use. In an emergency, contact your local emergency services directly (e.g., `112` ERSS or `102` National Ambulance Service in India).

---

## Capabilities
- **Structured Symptom Assessment (`/assessment`, `/questionnaire`)**: Adaptive conditional intake with searchable symptom selection, duration/severity/onset tracking, and explicit `answered` / `skipped` / `unanswered` safety-question states.
- **Deterministic Emergency Safety Engine (`src/engine/safetyEngine.ts`)**: Runs synchronously in the browser with zero AI dependency across 10 separated emergency pathways (respiratory, cardiovascular, neurological/stroke, seizure, infectious/meningeal, unconsciousness, hemorrhage, anaphylaxis, toxicology/overdose, mental health crisis) with clause-level contextual keyword safeguards.
- **12-Section Assessment Report & Local PDF Export (`/results`, `/consultation`)**: Transparent rule-by-rule explanation of every triggered rule, missing safety screening disclosures, print-friendly layout, and client-side multipage PDF export (`jspdf`).
- **Location-Aware Healthcare Navigation (`/navigation`)**: Browser geolocation (with manual search and country-aware ambiguous-location confirmation), Nominatim reverse geocoding, OpenStreetMap Overpass/Nominatim (or optional Google Places) hospital/clinic discovery, exact Haversine radius filtering, and interactive Leaflet map (Esri World Street Map tiles).
- **Health Information Library (`/library`)**: Live search against the official U.S. National Library of Medicine (NIH) MedlinePlus Web Service with HTML/XSS sanitization and trusted URL validation.
- **Health Education Explainer (`/explainer`)**: Optional server-side Google Gemini integration with curated educational fallback grounded in official NIH MedlinePlus, NHS, and WHO links.

---

## Architecture & Technology Stack
- **Frontend**: React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router v7, Leaflet, Framer Motion, Lucide Icons, dynamic `jspdf`.
- **Backend**: Node.js + Express (`server/app.ts`) deployed via Vercel Serverless Functions (`api/index.ts`) with Zod v4 validation, Helmet CSP/security headers, strict CORS allowlist, 16 KB body cap, shared rate-limit/cache store (`server/services/sharedStore.ts` — Upstash Redis REST or local memory), and provider circuit breakers.
- **Database / Auth**: None. Assessment inputs stay strictly in React memory (`AssessmentContext`) with zero `localStorage`, `sessionStorage`, or cookie persistence.

---

## Local Setup & Commands

### Prerequisites
- Node.js 22+

### Install
```bash
npm install
```

### Environment Variables (Optional)
Copy `.env.example` to `.env` (never commit `.env`):
- `PORT` (default `3001`)
- `ALLOWED_ORIGINS` (comma-separated CORS allowlist)
- `VITE_API_BASE_URL` (leave blank for local Vite proxy or same-origin Vercel)
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (optional shared serverless rate-limit & cache store on Vercel)
- `GEMINI_API_KEY` & `GEMINI_MODEL` (optional server-side Gemini key; never prefix with `VITE_`)
- `GOOGLE_MAPS_API_KEY` (optional server-side Google Places key; never prefix with `VITE_`)

### Run Locally
```bash
npm run dev
# Frontend: http://127.0.0.1:5173
# Backend API: http://127.0.0.1:3001
```

### Verification & Testing Commands
```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint across src/, server/, api/
npm run test        # Vitest unit, safety, security, and React integration tests
npm run build       # TypeScript check + production Vite build
npm run test:e2e    # Playwright E2E tests (requires `npx playwright install chromium`)
```

---

## Authoritative Production Deployment (Vercel)
Vercel (`https://medisense-ai-two.vercel.app/`) is the authoritative production environment.
- Build command: `npm run build` | Output directory: `dist`
- `vercel.json` routes `/api/(.*)` to `api/index.ts` (`maxDuration: 15`), serves the SPA, and sets `Content-Security-Policy`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
- GitHub Actions (`.github/workflows/ci.yml`) runs `typecheck`, `lint`, `test`, and `build` on every push and pull request to `main`.

---

## Privacy, Attribution & Known Limitations
- **Privacy**: Assessment answers stay in browser memory only. On `/navigation`, browser coordinates are rounded to 3 decimal places (~110 m) before querying the server and never stored in browser storage. No HIPAA, GDPR, or DPDP Act compliance is claimed without independent legal review.
- **External Provider Attribution**: Health topics via NIH MedlinePlus (`medlineplus.gov`); facility listings via OpenStreetMap contributors (Overpass & Nominatim) or Google Maps Platform; map tiles via Esri World Street Map.
- **Clinical & Technical Limitations**: All safety rules are pending licensed clinical approval; keyword detection is English-only and supplementary; directory listings may be incomplete or outdated and do not verify operational emergency capability.
