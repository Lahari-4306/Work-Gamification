# Work Gamification

A production-ready **FastAPI + React + PostgreSQL** application for AI-assisted behavioural assessment through two interactive games: **Grocery Planning** and **The Watch**.

---

## 🎯 Project Overview

Work Gamification measures real-world decision-making behaviours by observing participants in controlled, game-like scenarios. The application captures high-fidelity event streams (ULID-deduplicated, server-validated), computes 15 behavioural indicators, and provides administrative tools for scenario management, participant assignment, and results analysis.

**Primary Use Case**: Behavioural research and assessment in organizational or educational settings.

---

## 🎮 Application Features

### Two Assessment Games

| Game | Domain | Core Mechanics | Behavioural Indicators |
|------|--------|----------------|------------------------|
| **Grocery Planning** | Resource allocation & planning | Multi-trip shopping with budget, changing prices, evolving requirements | 8 indicators: decision time, comparison count, essential-first ratio, budget utilization, remaining budget, plan revisions, adaptation latency, abandonment rate |
| **The Watch** | Threat detection & rule adaptation | Radar monitoring with standing orders that change across phases | 7 indicators: detection latency, accuracy, false alarm rate, missed event rate, scan coverage, rule adaptation latency, post-change accuracy |

### Admin Capabilities
- **Scenario Management**: Create versioned scenarios with JSON definitions and scoring rules
- **Participant Assignment**: Assign scenarios to participants with due dates
- **Analytics Dashboard**: Aggregate statistics, CSV/JSON export
- **Audit Logging**: Immutable action log for compliance

### Participant Experience
- Secure registration and login with email/password
- JWT access tokens (15 min) + rotating refresh tokens (7 days) with reuse detection
- Guided game sessions with real-time feedback
- Results visualization after completion

---

## 👥 Roles & Authentication

| Role | Capabilities |
|------|--------------|
| **Administrator** | Full CRUD on scenarios, assignments, users; analytics export; audit log access |
| **Participant** | View assigned scenarios; start/complete sessions; view own results |

**Authentication Flow**:
1. Register → email + password (Argon2 hash)
2. Login → access token (JWT RS256/HS256) + refresh token
3. Refresh rotation → old token revoked, new token issued; reuse detection revokes entire token family
4. Admin actions require `require_admin` dependency; participant actions require `require_participant`

---

## 🛒 Grocery Planning Game

**Scenario Parameters** (configurable per version):
- Trip count (default 3)
- Trip duration (default 12 min)
- Products per trip (default 12)
- Initial budget
- Price volatility (0–1)
- Requirement change rate
- Essential ratio (0–1)

**Gameplay**:
1. Participant sees shelf of products with hidden prices
2. Inspect products to reveal price, quality, nutrition
3. Add to cart within budget
4. Meet category requirements (essential/preferred/optional)
5. Submit trip → next trip with price changes & new requirements
6. Final score computed from 8 behavioural indicators

**Scoring Weights** (configurable):
- Essential-first weight
- Budget utilization weight
- Comparison bonus
- Adaptation penalty
- Decision time weight

---

## 🎯 The Watch Game

**Scenario Parameters**:
- Session duration (seconds)
- Phase definitions (approach → identification → engagement → post-engagement)
- Contact spawn schedule (server-authoritative)
- Standing orders per phase
- False contact rate / stealth contact rate

**Gameplay**:
1. Contacts spawn on radar (server-authoritative schedule)
2. Participant inspects contacts to see classification, speed, zone
3. Standing orders dictate correct response: **ALLOW / CHALLENGE / ALARM**
4. Phases change standing orders mid-session
5. Session ends on time expiry or manual completion
6. Final score computed from 7 behavioural indicators

**Standing Order Logic**:
- Most specific matching order wins (zone + classification > classification > speed)
- Library of 8 standard orders (SO-001 through SO-008)
- Admin defines active orders per phase in scenario JSON

---

## 📊 Event Logging & Behavioural Indicators

### Event Schema (ULID-deduplicated)
```json
{
  "event_id": "ulid",
  "event_type": "product_inspected | cart_updated | contact_response | ...",
  "event_schema_version": "1.0.0",
  "utc_timestamp": "ISO8601",
  "elapsed_ms": 12345,
  "state_json": { "trip": 1, "cart": {...} },
  "info_available_json": { "product_id": "milk_1L" },
  "payload_json": { "product_id": "milk_1L", "quantity": 2 }
}
```

### Validation (Server-Side)
- ULID uniqueness (`event_id` unique constraint)
- Monotonic `elapsed_ms` per session
- Schema version compatibility
- Payload structure validation

### 15 Indicators (Incomplete-Session Safe)
All indicators return `null` (not imputed) when sample count is insufficient. Each indicator includes `*_sample_count` metadata.

**Grocery (8)**: `avg_decision_time_ms`, `comparison_count`, `essential_first_ratio`, `budget_utilization`, `remaining_budget_ratio`, `plan_revision_count`, `adaptation_latency_ms`, `abandonment_rate`

**Watch (7)**: `detection_latency_ms`, `detection_accuracy`, `false_alarm_rate`, `missed_event_rate`, `scan_coverage`, `rule_adaptation_latency_ms`, `post_change_accuracy`

---

## 🏗 Technology Stack

| Layer | Technology |
|-------|------------|
| **Backend** | FastAPI 0.165, Python 3.11, async SQLAlchemy 2.0, asyncpg |
| **Database** | PostgreSQL (Neon serverless), Alembic migrations |
| **Auth** | python-jose (JWT RS256/HS256), passlib (Argon2), slowapi rate limiting |
| **Frontend** | React 18, TypeScript 5, Vite 5, React Router 7, Zustand, Recharts 3 |
| **3D/Visualization** | Three.js, @react-three/fiber, @react-three/drei, GSAP |
| **Styling** | Tailwind CSS 3, PostCSS |
| **CI/CD** | GitHub Actions (pytest + npm build), Fly.io + Netlify deployment |
| **Hosting** | Fly.io (backend), Netlify (frontend), Neon (DB), Upstash Redis (optional) |

---

## 🏛 Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Netlify CDN   │────▶│  React SPA       │────▶│  Fly.io API      │
│  (Static Host)  │     │  (Vite/TS/React) │     │  (FastAPI)       │
└─────────────────┘     └──────────────────┘     └────────┬─────────┘
                                                          │
                              ┌───────────────────────────┘
                              ▼
                    ┌──────────────────┐
                    │  Neon PostgreSQL │
                    │  (Async SQLAlchemy)│
                    └──────────────────┘
                              │
                    ┌─────────┴─────────┐
                    ▼                   ▼
            ┌───────────────┐   ┌───────────────┐
            │  Upstash Redis│   │  GitHub Actions│
            │  (Rate Limit) │   │  (CI/CD)      │
            └───────────────┘   └───────────────┘
```

**Key Design Decisions**:
- **Async throughout**: FastAPI + asyncpg + SQLAlchemy 2.0 async
- **Server-authoritative game logic**: Contact spawns, price changes, phase transitions computed server-side
- **Event sourcing**: Raw events stored immutably; features computed on-demand
- **Stateless API**: JWT tokens; Redis only for distributed rate limiting (optional)
- **Database-first migrations**: Alembic with `release_command` on Fly.io deploy

---

## 📁 Directory Structure

```
work-gamification/
├── backend/                    # FastAPI application
│   ├── app/
│   │   ├── api/               # API routers (auth, admin, assignments, scenarios, games, analytics)
│   │   ├── core/              # Config, logging, rate limiter
│   │   ├── database/          # Async SQLAlchemy session, base
│   │   ├── models/            # SQLAlchemy models (User, Session, Event, etc.)
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # Business logic (auth, games, features)
│   │   └── tests/             # Pytest suite (73 tests)
│   ├── alembic/               # 4 migrations
│   ├── Dockerfile             # Fly.io container
│   ├── fly.toml               # Fly.io config
│   ├── requirements.txt
│   └── .env.example           # Environment template
├── src/                        # React frontend
│   ├── gamification/          # Work Gamification SPA
│   │   ├── components/        # Game components (Shelf, Cart, Monitor, etc.)
│   │   ├── context/           # AuthContext
│   │   ├── pages/             # Route pages (Login, Dashboard, Games, Admin)
│   │   └── services/          # API clients
│   ├── components/            # Shared UI components
│   ├── hooks/                 # Custom React hooks
│   ├── services/              # Shared services (api.ts)
│   ├── store/                 # Zustand stores
│   ├── utils/                 # Utilities
│   ├── main-gamification.tsx  # SPA entry point
│   └── App.tsx                # Root component
├── .github/workflows/
│   ├── ci.yml                 # CI: pytest + npm build
│   └── deploy.yml             # Manual deploy to Fly.io + Netlify
├── netlify.toml               # Netlify config
├── package.json               # Frontend dependencies
├── tsconfig.json              # TypeScript config
├── vite.config.ts             # Vite config
├── tailwind.config.js         # Tailwind config
├── README.md                  # This file
└── .gitignore
```

---

## 💻 Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL (local or Neon)
- Redis (optional, for rate limiting)

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with local DATABASE_URL, SECRET_KEY, etc.
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
npm install
# Create .env.local with VITE_API_BASE_URL=http://localhost:8000/api/v1
npm run dev
```

### Run Tests
```bash
cd backend && python -m pytest -v
npm run build  # TypeScript + Vite build verification
```

---

## 🔧 Environment Variable Configuration

### Backend (`.env` or Fly.io secrets)
| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | `postgresql+asyncpg://user:pass@host/db?sslmode=require` |
| `SECRET_KEY` | ✅ | HS256 fallback (64-char random) |
| `JWT_PRIVATE_KEY` | For RS256 | PEM private key |
| `JWT_PUBLIC_KEY` | For RS256 | PEM public key |
| `REFRESH_TOKEN_SECRET` | ✅ | Refresh token signing (64-char random) |
| `RATE_LIMIT_REDIS_URL` | Optional | `redis://...` for distributed rate limiting |
| `CORS_ORIGINS` | ✅ | Comma-separated (e.g., `https://app.netlify.app`) |
| `ENVIRONMENT` | ✅ | `development` or `production` |
| `LOG_LEVEL` | Optional | `DEBUG`, `INFO`, `WARNING` |
| `SENTRY_DSN` | Optional | Error tracking |

### Frontend (Netlify env or `.env.local`)
| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_BASE_URL` | ✅ | Backend API base (e.g., `https://api.fly.dev/api/v1`) |

### Generate RS256 Keys
```bash
openssl genrsa -out private_key.pem 2048
openssl rsa -in private_key.pem -pubout -out public_key.pem
```

---

## 🗄 Database Migrations

4 migrations in `backend/alembic/versions/`:

| ID | Description |
|----|-------------|
| `0001` | Baseline |
| `0002` | users, consents, scenarios, game_assignments, audit_logs + enums |
| `0003` | refresh_tokens (rotation, reuse detection, family revocation) |
| `0004` | sessions, raw_game_events, calculated_features, results + enums |

**Run**: `alembic upgrade head` (automatically via Fly.io `release_command`)

**Rollback**: `alembic downgrade -1`

---

## 🧪 Backend Testing

```bash
cd backend
python -m pytest tests/ -v
# 73 tests covering:
# - Auth (register, login, refresh, rotation, reuse detection)
# - RBAC (admin/participant dependencies)
# - Scenarios CRUD
# - Assignments
# - Games (session start, event ingestion, completion)
# - Event validation (ULID, elapsed monotonic, schema)
# - Feature calculation (grocery + watch indicators)
# - Rate limiting
```

---

## 🏗 Frontend Production Build

```bash
npm run build
# Runs: tsc && vite build
# Output: dist/ (served by Netlify)
# Features: vendor chunking, path aliases (@/), strict TS
```

---

## 🚀 Deployment Architecture

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| **Neon PostgreSQL** | Primary database | 0.5 GB, 1 project, scales to zero |
| **Fly.io** | Backend containers | 3 shared-cpu-1x VMs, 3GB volume, 160 GB/mo bandwidth |
| **Netlify** | Frontend hosting | 100 GB bandwidth, 300 build min/mo |
| **Upstash Redis** | Rate limiting (optional) | 10k requests/day, 256 MB |
| **GitHub Actions** | CI/CD | 2000 min/mo (private) |

**Fly.io requires credit card** for account verification (free allowance still applies).

**Deployment Sequence**:
1. Create Neon project → get `DATABASE_URL`
2. `fly launch --name work-gamification-api --region iad --no-deploy`
3. Set Fly secrets (DATABASE_URL, JWT keys, etc.)
4. `fly deploy --config backend/fly.toml` (runs migrations via `release_command`)
5. Netlify: connect repo, set `VITE_API_BASE_URL`, deploy
6. Configure GitHub secrets: `FLY_API_TOKEN`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`
7. Trigger `workflow_dispatch` for future deployments

---

## 🔒 Security, Privacy & Limitations

### Security Implemented
- **No hardcoded secrets**: All via environment variables
- **JWT RS256 primary** with HS256 fallback; algorithm confusion prevented
- **Refresh token rotation** with reuse detection → family revocation
- **Argon2 password hashing**
- **CORS restricted** to configured origins
- **Rate limiting** (slowapi): Redis distributed + in-memory fallback
- **SQL injection prevention**: SQLAlchemy ORM + parameterized queries
- **Input validation**: Pydantic schemas on all endpoints
- **Audit logging**: All admin actions logged

### Privacy
- No PII beyond email and optional full name
- Event data pseudonymized (UUID references)
- No third-party analytics or tracking

### Known Limitations
- **In-memory rate limiting** per container (single-machine free tier OK; multi-machine needs Redis)
- **Single-region deployment** (iad) on free tier
- **Neon scales to zero** → cold start latency on first request
- **No email verification** in current auth flow
- **WebSocket not implemented** (polling used for real-time updates)
- **Frontend bundle includes Three.js** (~200KB gzipped) — consider lazy loading for non-game pages

---

## 📄 License

MIT License — see `LICENSE` file (to be added).

---

## 🤝 Contributing

See `CONTRIBUTING.md` (to be added) for development workflow, code style, and PR process.