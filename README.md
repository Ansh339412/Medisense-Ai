# MediSense AI

### Health information, symptom structuring, and healthcare navigation

MediSense AI is a web application that helps people organize self-reported symptoms, understand general health information, recognize selected warning signs, prepare for a healthcare consultation, and find nearby healthcare facilities.

It combines a structured symptom questionnaire, a deterministic warning-rule engine, optional AI-assisted **general health education**, health-topic search, consultation preparation, and location-based healthcare directory search.

**Public application:** https://medisense-ai-two.vercel.app/  
**Source repository:** https://github.com/Ansh339412/Medisense-Ai

> **Important:** MediSense AI is an informational and organizational tool. It does not diagnose conditions, provide treatment, prescribe medication, or replace a qualified healthcare professional. Its symptom rules are pending clinical approval and have not been clinically validated. Do not use the application to decide that an emergency is safe to ignore.

---

## What the application currently provides

- **Structured symptom assessment** — guides users through symptom selection and relevant follow-up questions.
- **Explainable assessment results** — presents the information entered and the warning rules that were triggered.
- **Deterministic warning checks** — evaluates selected warning signs independently of the AI explainer.
- **General health education** — offers an optional Gemini-backed explainer with a curated educational fallback when available.
- **Health-topic search** — retrieves health information from the MedlinePlus Web Service.
- **Healthcare navigation** — requests browser location permission on the navigation page or accepts a manually entered place, then searches directory listings for nearby facilities.
- **Map and facility listings** — displays mapped facilities, available contact details, approximate distance, directions, listing source, and available source-record update information.
- **Consultation preparation** — helps organize information for a healthcare appointment and generate a local PDF.
- **Privacy and safety information** — describes important limitations, data handling intentions, and the status of the emergency rule registry.

Availability of AI explanations and external healthcare/health-topic data depends on server configuration and third-party services. Directory listings may be incomplete or out of date.

## Medical and safety limitations

MediSense AI is **not a medical device or diagnostic service**. It must not be relied upon as a substitute for professional medical assessment.

- The symptom questionnaire and urgency-related outputs are informational and are not a clinically approved triage protocol.
- The emergency warning-rule registry is currently marked **Pending Clinical Approval**. The rules have not been clinically validated.
- A warning not being triggered does not mean that a person is safe or does not need medical care.
- AI-generated explanations can be inaccurate, incomplete, or unavailable. They must not be treated as a diagnosis or personal treatment recommendation.
- The AI explainer is intended for general/synthetic educational questions, not personal symptom diagnosis. Do not submit identifiable health information.
- Healthcare directory results are third-party listings, not confirmation that a facility is open, licensed, equipped, accepting patients, or able to provide emergency care. Contact a facility directly to confirm.
- In an emergency, contact local emergency services immediately. Do not wait for an application assessment or hospital search.

### Emergency services in India

The application includes references to the following Indian emergency contacts. Check the official sources and local availability if in doubt.

| Service | Number | Official information |
|---|---:|---|
| Emergency Response Support System | 112 | [Ministry of Home Affairs – ERSS](https://www.mha.gov.in/emergency-response-support-system-erss) |
| National Ambulance Service | 102 | [National Health Mission – Ambulance Services](https://nhm.gov.in/nhm/index1.php?lang=1&level=2&lid=189&sublinkid=1217) |

For users outside India, use the emergency number applicable to their location.

---

## Application architecture

The repository uses a React/Vite frontend and an Express API. The Express application is exported as a Vercel serverless function for the primary Vercel deployment and can also be run locally.

```text
MediSense AI
├── Frontend
│   ├── React 19
│   ├── TypeScript
│   ├── Vite
│   ├── React Router
│   ├── Tailwind CSS
│   └── Leaflet map
│
├── API
│   ├── Express
│   ├── Zod request validation
│   ├── Helmet security headers
│   ├── CORS configuration
│   ├── Express rate limiting
│   └── API routes
│
├── Application services
│   ├── Deterministic symptom/warning rules
│   ├── Gemini educational explainer (optional)
│   ├── MedlinePlus health-topic search
│   └── Healthcare directory search
│
└── Hosting
    └── Vercel (primary deployment target)
```

### Main application routes

| Route | Purpose |
|---|---|
| `/` | Home |
| `/assessment` | Assessment introduction |
| `/questionnaire` | Symptom questionnaire |
| `/results` | Assessment results |
| `/explainer` | General health education |
| `/library` | Health-topic library |
| `/navigation` | Nearby healthcare discovery |
| `/consultation` | Consultation preparation |
| `/privacy-safety` | Privacy, security, and clinical-safety information |

### API endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | API health/configuration response |
| `/api/hospitals` | GET | Search nearby healthcare directory listings |
| `/api/medlineplus` | GET | Search MedlinePlus health topics |
| `/api/ai-explainer` | POST | General/synthetic educational explanation |

The API validates incoming requests and returns controlled error responses. The health endpoint reports configuration information; it should not be interpreted as a guarantee that every upstream provider is currently available.

---

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Maps | Leaflet |
| Backend | Node.js, Express, TypeScript |
| Input validation | Zod |
| Security middleware | Helmet, CORS |
| API rate limiting | express-rate-limit |
| AI integration | Google Gemini API (optional) |
| Health information | MedlinePlus Web Service |
| Healthcare directory | OpenStreetMap Nominatim and Overpass; optional Google Places integration |
| PDF generation | jsPDF |
| Unit/component testing | Vitest, Testing Library |
| End-to-end testing | Playwright |
| Deployment | Vercel |

There is no Supabase database requirement in the current application architecture.

---

## Data handling and privacy notes

The application is designed to minimize the handling of sensitive information. Review the in-app Privacy, Security & Clinical Safety page before using the service.

The current implementation has the following relevant behaviours:

- Assessment state is held in the browser application's in-memory React context. It is not intentionally persisted to localStorage or sessionStorage.
- The consultation-preparation PDF is generated in the browser.
- The AI explainer endpoint is restricted to general/synthetic educational requests and applies checks intended to reject personal identifiers and personal symptom/diagnosis requests. Do not submit personal health records or identifying information.
- MedlinePlus receives the health-topic search term.
- When location is granted, the browser coordinates are rounded to three decimal places before being sent for nearby facility discovery. The location is used to resolve a locality and search directory providers.
- Healthcare discovery may contact OpenStreetMap services or Google Places when configured. Their own terms and privacy practices also apply.
- Hosting and network providers may process standard request metadata such as IP addresses. Do not interpret in-memory assessment handling as a guarantee that no technical metadata is processed.

This README is a technical summary, not a substitute for a legally reviewed privacy notice. The actual production data flows, retention practices, third-party terms, and applicable legal obligations should be reviewed before making regulatory or compliance claims. MediSense AI does not claim HIPAA or GDPR compliance.

---

## External services and attribution

The following services may be used by the application:

- **Google Gemini API** — optional general health-education explanations. Requires a server-side API key.
- **MedlinePlus Web Service** — health-topic search from the U.S. National Library of Medicine, National Institutes of Health. [MedlinePlus](https://medlineplus.gov/)
- **OpenStreetMap Nominatim** — location search and reverse geocoding. [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
- **OpenStreetMap Overpass API** — healthcare directory data from OpenStreetMap contributors. [Overpass API](https://overpass-api.de/)
- **Google Places API** — optional alternative/augmenting place provider when configured.

External provider availability, coverage, attribution requirements, rate limits, and terms can change. The application must respect the current policies of each provider. A directory listing is not an endorsement or verification of a healthcare facility.

---

## Getting started

### Requirements

- Node.js (use a currently supported LTS release)
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Ansh339412/Medisense-Ai.git
cd Medisense-Ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Configure the variables you need:

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Local Express server port; defaults to `3001`. |
| `ALLOWED_ORIGINS` | Deployment-dependent | Comma-separated allowed browser origins for CORS. |
| `VITE_API_BASE_URL` | No | API base URL for a separately hosted frontend. Leave empty for same-origin Vercel/local proxy use. |
| `GEMINI_API_KEY` | No | Server-side Gemini key. Without it, live Gemini explanations are not available and the educational fallback may be used. |
| `GEMINI_MODEL` | No | Gemini model identifier; current example default is `gemini-2.0-flash`. |
| `GOOGLE_MAPS_API_KEY` | No | Optional server-side Google Places key. OpenStreetMap-based discovery is used when the Google provider is not configured. |

Never prefix server secrets with `VITE_`, expose them in frontend code, or commit a real `.env` file. The `.env.example` file is the reference for local configuration; deployment variables must be configured in the hosting provider's project settings.

### 4. Start the application

```bash
npm run dev
```

The development command starts:
- Vite frontend at `http://127.0.0.1:5173`
- Express API at `http://127.0.0.1:3001`

Vite proxies `/api` requests to the local Express server.

To run only the API:

```bash
npm run dev:server
```

To run only the frontend:

```bash
npm run dev:client
```

---

## Testing and build commands

The scripts below are defined in the current `package.json`.

| Command | Purpose |
|---|---|
| `npm run typecheck` | TypeScript type checking |
| `npm run lint` | ESLint checks |
| `npm run test` | Vitest test suite |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run build` | Type-check and create the Vite production build |
| `npm run preview` | Preview the built frontend locally |

Run the core checks before proposing a release:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

Playwright may require browser installation on a new development machine:

```bash
npx playwright install
```

A passing local build or mocked test suite does not prove that the deployed application or third-party integrations are working. Verify the deployed environment separately.

---

## Deployment

Vercel is the primary deployment target.

The repository includes:
- `vercel.json` for frontend routing, API function routing, function duration, and response security headers.
- `api/index.ts` to export the Express application as a Vercel function.
- `server/index.ts` for running the API as a standalone local Node process.

### Vercel setup

1. Import this GitHub repository into Vercel.
2. Use the repository's detected Vite/build configuration.
3. Configure required server-side environment variables in Vercel Project Settings.
4. Set `ALLOWED_ORIGINS` to the actual public frontend origin(s) where required.
5. Configure optional Gemini and Google Places credentials only if those integrations are enabled.
6. Deploy and inspect the deployment logs.
7. Verify the frontend routes and API endpoints on the deployed domain.
8. Re-run critical user journeys against the deployed environment.

Do not treat a successful deployment as proof of clinical approval, provider reliability, or full production readiness.

---

## Known limitations and release considerations

The following limitations should remain visible until they are genuinely resolved:

1. **Clinical review:** All emergency rules are marked Pending Clinical Approval. Qualified clinical review is required before making clinical validation or triage claims.
2. **Healthcare directory accuracy:** External map listings can be missing, stale, duplicated, or incorrectly categorized. Contact facilities to confirm details and capabilities.
3. **External provider dependency:** AI, geocoding, health-topic search, and facility discovery depend on third-party services and network availability.
4. **Rate-limit and cache architecture:** The current Express rate limiting and healthcare-service caches use process-local in-memory state. This is not a shared, distributed store across serverless instances. Review this architecture before expecting sustained multi-instance public traffic.
5. **Operational monitoring:** Configure and verify production monitoring, alerting, backup/incident procedures, and provider-failure visibility appropriate to the deployment.
6. **Legal and privacy review:** Review applicable privacy, consumer-protection, health-product, and child-safety requirements for the intended markets and user population.
7. **Live verification:** Automated tests, especially tests using mocked external providers, must be supplemented with production smoke tests and real integration checks.

Do not remove or soften these limitations merely to make the product appear more mature.

---

## Contributing

1. Fork the repository.
2. Create a focused feature or fix branch.
3. Install dependencies and configure a local environment.
4. Add or update tests for behaviour changes.
5. Run typecheck, lint, unit tests, build, and relevant end-to-end tests.
6. Open a pull request describing the change, test evidence, and any remaining limitations.

Never submit real patient information, API credentials, or other sensitive data in issues, pull requests, fixtures, or test recordings.

---

## Project links

- **Application:** https://medisense-ai-two.vercel.app/
- **GitHub repository:** https://github.com/Ansh339412/Medisense-Ai
- **MedlinePlus:** https://medlineplus.gov/
- **OpenStreetMap:** https://www.openstreetmap.org/

---

**MediSense AI**  
*Helping people organize health information and prepare for informed conversations with healthcare professionals.*
