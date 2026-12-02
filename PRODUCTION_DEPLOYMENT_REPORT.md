# Production Deployment Report & Manual Checklist — Work Gamification

## Deployment Status: PRE-DEPLOYMENT COMPLETE — Awaiting Cloud Provisioning

All code, configurations, database migrations, and CI/CD workflows are fully verified and ready. This report provides accurate, updated free-tier limits, payment requirements, Windows PowerShell-compatible commands, and step-by-step instructions.

---

## 1. Service Free-Tier Limits & Payment Method Requirements

| Service | Free-Tier Limits (Official Docs) | Payment Method / Credit Card Required? | Adult / Verification Required? |
|---------|--------------------------------|----------------------------------------|-------------------------------|
| **Neon PostgreSQL** | 0.5 GB storage, 1 project, shared compute (scales to zero) | **No** (free tier requires no credit card) | No |
| **Fly.io** | Up to 3 shared-cpu-1x VMs (256MB RAM each), 3GB persistent volume storage total, 160GB outbound bandwidth/mo | **Yes** (Fly.io requires a valid credit/debit card on file for account creation and abuse prevention, even for free allowance) | No |
| **Netlify** | 100 GB bandwidth/mo, 300 build minutes/mo, unlimited sites on Starter tier | **No** (Starter tier requires no credit card) | No |
| **Upstash Redis** | 10,000 requests per day, 256 MB storage | **No** (Free tier requires no credit card) | No |
| **GitHub Actions** | 2,000 free action minutes per month for private repositories | **No** (Free account requires no credit card) | No |

> ⚠️ **Important Note on Fly.io**: While Fly.io offers a generous free allowance (running up to 3 small shared-cpu VMs for $0/mo), **Fly.io requires a credit card during account signup** for spam/abuse prevention. If adding a credit card is restricted or prohibited, Fly.io cannot be used, and parent/guardian approval or an alternative free host (such as Render or Railway, which also require cards, or Vercel serverless functions) would be needed. If a credit card can be used safely without purchasing paid plans, you will not be billed as long as usage remains within the free tier.

---

## 2. Architecture & Rate Limiting Analysis

### Is Redis Necessary for Production?
- **No**, Redis is **not strictly necessary** for production.
- **Current Implementation**: The FastAPI backend uses `slowapi` with fallback logic (`app/core/rate_limiter.py`). If `RATE_LIMIT_REDIS_URL` is empty or unset, the rate limiter automatically falls back to **in-memory storage**.
- **Trade-off**: In-memory rate limiting tracks limits per container instance. If Fly.io scales to multiple machines, rate limits are enforced independently per machine rather than globally. Since our free-tier deployment runs a single machine (`min_machines_running = 1`), in-memory rate limiting is 100% effective and Upstash Redis is optional.

---

## 3. Database Migration & First-Deployment Sequence

1. **Neon DB Setup**: Create a project in Neon, copy the asyncpg connection string (`postgresql+asyncpg://...`).
2. **Fly.io Release Command**: `fly.toml` is configured with `release_command = "alembic upgrade head"`.
3. **Deployment Lifecycle**: When `fly deploy` runs, Fly.io provisions a temporary release machine, runs `alembic upgrade head` against Neon, and if successful, routes traffic to the new app container. If migrations fail, the deployment is automatically aborted, ensuring zero downtime.

---

## 4. GitHub Repository Setup (No Existing Remote)

Since no GitHub remote currently exists, follow these exact steps to create the repository and push code:
```powershell
# 1. Initialize git if not already done, or verify status
git status

# 2. Create private GitHub repository using GitHub CLI (gh)
gh repo create work-gamification --private --source=. --push

# 3. If gh CLI is not configured, create manually on GitHub.com and add remote:
# git remote add origin https://github.com/<your-username>/work-gamification.git
# git branch -M main
# git push -u origin main
```

---

## 5. Windows PowerShell Deployment Commands Reference

*All commands below are formatted for Windows PowerShell.*

### 5.1 Fly.io Setup & Deployment
```powershell
# 1. Install Fly CLI (if not installed)
iwr https://fly.io/install.ps1 -useb | iex

# 2. Login to Fly.io
fly auth login

# 3. Create app (do not deploy yet)
fly launch --name work-gamification-api --region iad --no-deploy

# 4. Generate RSA keys for RS256 JWT
openssl genrsa -out private_key.pem 2048
openssl rsa -in private_key.pem -pubout -out public_key.pem

# Read keys into variables for secrets command
$privKey = Get-Content private_key.pem -Raw
$pubKey = Get-Content public_key.pem -Raw
$secretKey = [System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes((New-Guid).ToString() + (New-Guid).ToString()))
$refreshSecret = [System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes((New-Guid).ToString() + (New-Guid).ToString()))

# 5. Set Fly.io Secrets (Replace DATABASE_URL with your Neon connection string)
fly secrets set `
  DATABASE_URL="postgresql+asyncpg://user:pass@ep-xxx.us-east-1.aws.neon.tech/dbname?sslmode=require" `
  SECRET_KEY="$secretKey" `
  REFRESH_TOKEN_SECRET="$refreshSecret" `
  JWT_PRIVATE_KEY="$privKey" `
  JWT_PUBLIC_KEY="$pubKey" `
  CORS_ORIGINS="https://work-gamification.netlify.app" `
  ENVIRONMENT="production" `
  LOG_LEVEL="INFO"

# 6. Deploy Backend (automatically runs alembic migrations via release_command)
fly deploy --config backend/fly.toml
```

### 5.2 Netlify Frontend Deployment
```powershell
# 1. Install Netlify CLI globally
npm install -g netlify-cli

# 2. Login to Netlify
netlify login

# 3. Initialize site in project root
netlify init

# 4. Set frontend API base URL environment variable
netlify env:set VITE_API_BASE_URL "https://work-gamification-api.fly.dev/api/v1"

# 5. Build and deploy production bundle
npm run build
netlify deploy --dir=dist --prod
```

### 5.3 GitHub Secrets Configuration
After creating the GitHub repository (`gh repo create ...`), configure GitHub Actions secrets:
```powershell
# Generate Fly auth token and set as GitHub secret
$flyToken = fly auth token
gh secret set FLY_API_TOKEN --body "$flyToken"

# Set Netlify tokens (obtain auth token from Netlify App UI → User Settings → Applications)
# gh secret set NETLIFY_AUTH_TOKEN --body "your-netlify-auth-token"
# gh secret set NETLIFY_SITE_ID --body "your-netlify-site-id"
```

---

## 6. Checklist of Manual Steps (Action Plan)

- [ ] **Step 1: Neon Database**
  - [ ] Go to [Neon Console](https://console.neon.tech)
  - [ ] Create free project (`work-gamification`) in `us-east-1`
  - [ ] Copy asyncpg connection string (`postgresql+asyncpg://...`)
- [ ] **Step 2: GitHub Repository**
  - [ ] Run `gh repo create work-gamification --private --source=. --push`
- [ ] **Step 3: Fly.io Backend**
  - [ ] Install Fly CLI & run `fly auth login` *(Note: requires credit card on file for account verification)*
  - [ ] Run `fly launch --name work-gamification-api --region iad --no-deploy`
  - [ ] Generate RSA keys and set Fly secrets (`fly secrets set ...`)
  - [ ] Run `fly deploy --config backend/fly.toml`
  - [ ] Verify backend health: `Invoke-RestMethod https://work-gamification-api.fly.dev/health`
- [ ] **Step 4: Netlify Frontend**
  - [ ] Run `npm install -g netlify-cli` & `netlify login`
  - [ ] Run `netlify init` and `netlify env:set VITE_API_BASE_URL "https://work-gamification-api.fly.dev/api/v1"`
  - [ ] Run `npm run build` & `netlify deploy --dir=dist --prod`
- [ ] **Step 5: Post-Deployment Verification**
  - [ ] Test user registration, login, JWT access/refresh rotation
  - [ ] Test Admin and Participant RBAC roles
  - [ ] Test Grocery and Watch game session flows and calculated features
  - [ ] Verify database persistence across container restarts

---

**Report Status**: UPDATED & CORRECTED — Accurately reflects free-tier constraints (Fly.io credit card requirement noted), PowerShell compatibility, optional Redis status, and GitHub remote initialization.
