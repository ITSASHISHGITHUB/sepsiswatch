## Web and gateway

> Placeholder section: the ML author will write the rest of this README (training, metrics, data).

SepsisWatch is a portfolio project, not a medical device. Decision support only.

### Web (`web/`)
Next.js 16, React 19, MUI v9, Tailwind CSS 4, Redux Toolkit, Montserrat self-hosted.
Pages: `/` overview, `/monitor` live ward replay, `/patients/[id]` full risk timeline vs onset, `/results`, `/about`.

Two modes:
- **Static** (default for deploy, `NEXT_PUBLIC_STATIC=1`): reads `${basePath}/data/demo.json`, produced by `ml/export_static.py` into `web/public/data/`. Patient pages are pre-rendered from that file via `generateStaticParams`.
- **Live** (`NEXT_PUBLIC_API_URL` set, static off): alert notes come from the gateway (`/alerts/explain`, auto-login as the demo clinician), replay frames come from the FastAPI WebSocket (`NEXT_PUBLIC_WS_URL`, or derived from the API URL). Pausing drops incoming frames; changing speed reconnects the stream.

```bash
cd web && npm ci
npm run dev                                   # dev server (set NEXT_PUBLIC_STATIC=1 to use demo.json)
NEXT_PUBLIC_STATIC=1 NEXT_PUBLIC_BASE_PATH=/sepsiswatch npm run build   # static site in web/out
```
`.github/workflows/deploy.yml` builds the static site and deploys it to GitHub Pages.

### Gateway (`gateway/`)
NestJS 11 (TypeScript) gateway in front of the FastAPI service.

| Route | Roles | Upstream |
|---|---|---|
| `POST /auth/login` | public | demo in-memory users, bcryptjs hashes, JWT |
| `GET /patients`, `GET /patients/:id` | any logged-in | FastAPI `WS /ws/replay` (cached 60 s) |
| `POST /scores` | any logged-in | `POST /score` |
| `POST /alerts/explain` | clinician, admin | `POST /explain`, audited |
| `GET /results` | admin | `GET /results` (raw), audited |
| `GET /audit` | admin | in-memory audit trail of alert views |

Config (env): `AI_SERVICE_URL` (default `http://localhost:8000`), `JWT_SECRET` (required when `NODE_ENV=production`), `PORT` (4000), `CORS_ORIGINS`. See `gateway/.env.example`.

**Demo-only seed users** (published on purpose, never use real credentials here): `clinician` / `clinician-demo`, `admin` / `admin-demo`.

```bash
cd gateway && npm ci && npm run build && npm test   # unit tests + supertest e2e (AI service stubbed)
AI_SERVICE_URL=http://localhost:8000 JWT_SECRET=dev npm start
```
Every request is logged (method, URL, status, duration, user; no bodies or tokens). Alert views and raw-results reads are written to the audit trail.

### Docker
```bash
JWT_SECRET=change-me docker compose up --build   # api :8000, gateway :4000, web :3000 (live mode)
```
Needs trained `artifacts/` and `data/` in the repo directory.
