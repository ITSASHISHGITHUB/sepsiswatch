# SepsisWatch

Early sepsis warning from hourly ICU vitals, up to 6 hours before onset. A portfolio project: **not a medical device, decision support only.**

Stack: PyTorch GRU + XGBoost + rule baseline (`ml/`), FastAPI scoring service with guarded LLM alert notes (`api/`), NestJS gateway with JWT auth, RBAC and audit trail (`gateway/`), Next.js 16 / MUI front end (`web/`).

## The problem
Sepsis kills when it is caught late. ICU staff see a stream of vitals and labs; the goal is a risk score every hour that rises early enough to act on, without drowning nurses in false alarms.

## Data
[PhysioNet/Computing in Cardiology Challenge 2019](https://physionet.org/content/challenge-2019/) (early sepsis prediction): hourly ICU records from two hospital systems, 40 variables, released under **CC BY 4.0**. The subset used here is 20,336 patients; the raw data is not committed (`data/` is git-ignored).

> Reyna MA, Josef CS, Jeter R, et al. Early Prediction of Sepsis From Clinical Data: The PhysioNet/Computing in Cardiology Challenge 2019. *Critical Care Medicine* 2020;48(2):210-217.
> Goldberger AL, et al. PhysioBank, PhysioToolkit, and PhysioNet. *Circulation* 2000;101(23):e215-e220.

## Method
- **Patient-level split** into train / validation / test, so no patient appears in two sets. Normalisation statistics come from the training set only.
- **Label**: the challenge's `SepsisLabel` is already shifted 6 hours (it turns 1 at `t_sepsis - 6`), so a positive prediction at hour *t* means "sepsis within about 6 hours".
- **Baselines**: *qSOFA-lite* (a transparent rule: respiratory rate >= 22 plus systolic BP <= 100, two of the three real qSOFA criteria because GCS is not in the data) and **XGBoost** on rolling-window features.
- **GRU**: reads the forward-filled, z-scored vitals and labs plus a measured/not-measured mask each hour, and outputs a risk every hour.
- **Threshold**: chosen on the validation set to reach about 80% patient-level sensitivity, then frozen and applied once to the test set.
- **Metrics**: AUROC, AUPRC, patient-level sensitivity before onset, median lead time (hours between first alert and onset), false alerts per patient-day.

## Results (held-out test: 3,052 patients, 269 septic)

| Model | AUROC | AUPRC | Sensitivity | Median lead (h) | False alerts / patient-day |
|---|---|---|---|---|---|
| qSOFA-lite (rule) | 0.568 | 0.026 | 91.8% | 30 | 2.82 |
| XGBoost | 0.812 | 0.115 | 79.6% | 26 | 0.51 |
| GRU | 0.793 | 0.130 | 78.8% | 22.5 | 0.39 |

**Reading AUPRC.** Sepsis is 2.2% of patient-hours, so a random scorer has AUPRC of about 0.022. qSOFA-lite at 0.026 is essentially random; the GRU at 0.130 is roughly 6x that. AUROC looks flattering on imbalanced data, so AUPRC and alert load are the numbers to trust.

**Alert-load trade-off.** qSOFA-lite catches the most patients (91.8%) but only by alarming constantly: 2.82 false alerts per patient-day. The GRU keeps about 79% sensitivity with 0.39 false alerts per patient-day, **about 7x fewer false alerts than qSOFA-lite**, which is what decides whether nurses keep trusting the alarm. XGBoost has the best AUROC and a similar profile. Lead times are medians over alerted septic patients and include early alerts that may be unspecific.

## Architecture

```mermaid
flowchart LR
  W["Next.js 16 (Vercel)"] -- "REST + JWT" --> G["NestJS gateway: auth, RBAC, audit"]
  W -- "WebSocket replay" --> A
  G -- "/score /explain /results" --> A["FastAPI + GRU"]
  A --> L["LLM note (Groq / Ollama)"]
  L --> V{"number-check guardrail"}
  V -- "pass" --> N["alert note"]
  V -- "fail" --> T["template note"]
```

**Guardrails**
- The LLM gets only the computed facts (risk, threshold, top drivers) and is told to quote them exactly and add no diagnoses or treatments.
- Every number in the generated note is checked against the facts; if any is invented, a fixed template note replaces it.
- Every note carries a decision-support disclaimer; the UI repeats it.
- Gateway: JWT login, roles (`clinician`, `admin`); only clinician/admin can request explanations, raw `/results` is admin-only; request logging and an audit trail of alert views; body validation with a whitelist.
- Without `GROQ_API_KEY` (or a local Ollama) notes use the template, so the service works with no LLM at all.

Alert drivers come from occlusion: hide one variable's history and measure how much the current risk drops.

## Run locally
```bash
pip install -r requirements.txt                      # training + API (torch, xgboost)
python -m ml.export_static                           # regenerate web/public/data/demo.json
uvicorn api.main:app --port 8000

cd gateway && npm ci && npm run build && npm test
AI_SERVICE_URL=http://localhost:8000 JWT_SECRET=dev PORT=4000 npm start

cd web && npm ci
NEXT_PUBLIC_API_URL=http://localhost:4000 NEXT_PUBLIC_WS_URL=ws://localhost:8000 npm run dev   # live mode
NEXT_PUBLIC_STATIC=1 npm run dev                                                          # static demo
pytest                                                                                    # python tests
```
`docker compose up --build` (with `JWT_SECRET` set) starts the same three services.

**Demo-only gateway users** (published on purpose, never use real credentials): `clinician` / `clinician-demo`, `admin` / `admin-demo`. Gateway routes: `POST /auth/login`, `GET /patients[/:id]`, `POST /scores`, `POST /alerts/explain` (clinician, admin), `GET /results` and `GET /audit` (admin), `GET /health`.

## Deploy (free tiers)
**Render (backends)**: New > Blueprint, point at this repo; `render.yaml` creates `sepsiswatch-api` (Python 3.12.10, `pip install -r requirements-api.txt`, `uvicorn api.main:app --host 0.0.0.0 --port $PORT`, health `/health`) and `sepsiswatch-gateway` (root `gateway`, `npm ci && npm run build`, `node dist/main.js`, health `/health`), both region Singapore, plan free. Then set:
- `sepsiswatch-api`: `GROQ_API_KEY` (optional), `CORS_ORIGINS` = your Vercel URL.
- `sepsiswatch-gateway`: `CORS_ORIGINS` = your Vercel URL. `JWT_SECRET` is generated. `AI_SERVICE_URL` is filled from the api service host; the gateway turns a bare host into `https://<host>.onrender.com`. If your service URL differs, set `AI_SERVICE_URL` to the full https URL.

**Vercel (web)**: import the repo, **Root Directory `web`**, framework Next.js, defaults for build/output. Environment variables: `NEXT_PUBLIC_API_URL` = gateway https URL, `NEXT_PUBLIC_WS_URL` = `wss://<api host>` (optional; derived from the API URL otherwise), `NEXT_PUBLIC_SITE_URL` = the site URL (for Open Graph). Without `NEXT_PUBLIC_API_URL` the app falls back to the bundled demo data.

**GitHub Pages (static, no servers)**: `.github/workflows/deploy.yml` builds `NEXT_PUBLIC_STATIC=1 NEXT_PUBLIC_BASE_PATH=/sepsiswatch` and deploys `web/out`.

**Cold starts.** Render free services sleep after ~15 minutes idle and take up to about a minute to wake. The live monitor shows "Free-tier server waking up, retrying" and retries with exponential backoff. The api also needs memory headroom for torch on the 512 MB plan; see `requirements-api.txt` (CPU-only torch).

## Limitations
- One dataset (two hospital systems, retrospective); no external or prospective validation, and no calibration study across sites.
- qSOFA-lite lacks Glasgow Coma Scale (not in the data), so it understates the real qSOFA and is a weak baseline.
- Sepsis onset labels are Sepsis-3 derived and approximate in time; lead-time numbers inherit that.
- Test set has 269 septic patients, so metrics carry sampling uncertainty (no confidence intervals reported).
- The web replay shows 12 held-out patients, not a live hospital feed.
- Alert notes summarise model drivers; they are not clinical reasoning. **Not a medical device; must not be used for clinical decisions.**
