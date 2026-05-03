# DocuWise — Complete Setup Guide

## Prerequisites — install these first

| Tool | Version | Download |
|------|---------|----------|
| Node.js | ≥ 18.x | https://nodejs.org |
| MongoDB | ≥ 6.x (local) OR Atlas (cloud) | https://mongodb.com |
| Git | any | https://git-scm.com |

---

## Step 1 — Get your API keys

### OpenAI API key (required for AI features)
1. Go to https://platform.openai.com/api-keys
2. Click **Create new secret key**
3. Copy and save it — you'll need it in `.env`

### HuggingFace token (optional — for BERT categorisation & NER)
1. Go to https://huggingface.co/settings/tokens
2. Click **New token** → select **Read** role
3. Copy and save it

> **Note:** The app works without these keys in development — it will use built-in fallback logic for summarisation, sentiment, categorisation, keyword extraction, entity recognition, and Q&A. The fallbacks produce reasonable results but are less accurate than the AI models.

---

## Step 2 — Set up MongoDB

### Option A: Local MongoDB (recommended for dev)

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Ubuntu / Debian:**
```bash
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

**Windows:**
1. Download the MSI installer from https://www.mongodb.com/try/download/community
2. Run the installer, choose "Complete" setup
3. MongoDB will run as a Windows service automatically

Local connection string: `mongodb://127.0.0.1:27017/docuwise`

### Option B: MongoDB Atlas (cloud — free tier available)
1. Go to https://cloud.mongodb.com
2. Create a free M0 cluster
3. Under **Database Access** — create a user with password
4. Under **Network Access** — add `0.0.0.0/0` (allow all IPs for dev)
5. Click **Connect** → **Connect your application**
6. Copy the connection string, replace `<password>` with your password

---

## Step 3 — Clone / extract the project

```bash
# If using git:
git clone <your-repo-url>
cd docuwise

# If using a zip download:
unzip docuwise.zip
cd docuwise
```

Your folder should look like:
```
docuwise/
├── frontend/
├── backend/
├── docs/
├── README.md
├── FILE_STRUCTURE.md
└── SETUP_GUIDE.md
```

---

## Step 4 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in your values:

```env
# ─── Server ───────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ─── MongoDB ──────────────────────────────────────────
# Local:  mongodb://127.0.0.1:27017/docuwise
# Atlas:  mongodb+srv://<user>:<pass>@cluster.mongodb.net/docuwise
MONGODB_URI=mongodb://127.0.0.1:27017/docuwise

# ─── Auth ─────────────────────────────────────────────
JWT_SECRET=pick_any_long_random_string_here_min_32_chars
JWT_EXPIRES_IN=7d

# ─── OpenAI ───────────────────────────────────────────
# Get from: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-your-key-here

# ─── HuggingFace (optional) ──────────────────────────
# Get from: https://huggingface.co/settings/tokens
HUGGINGFACE_API_TOKEN=hf_your-token-here

# ─── File Upload ──────────────────────────────────────
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=50

# ─── Frontend ─────────────────────────────────────────
FRONTEND_URL=http://localhost:5173

# ─── Collaboration ────────────────────────────────────
COLLAB_SSE_MAX_CONNECTIONS=50
COMMENT_AI_SUGGESTION=true

# ─── Activity ─────────────────────────────────────────
ACTIVITY_SSE_POLL_MS=5000
```

Install dependencies:
```bash
npm install
```

---

## Step 5 — Configure the frontend

```bash
cd ../frontend
cp .env.example .env.local
```

The default `.env.local` works as-is for local development:
```env
VITE_API_URL=http://localhost:5000
```

Vite's proxy config in `vite.config.js` automatically forwards all `/api` requests to the backend on port 5000 during development.

Install dependencies:
```bash
npm install
```

---

## Step 6 — Run the project

Open **two terminal windows**:

### Terminal 1 — Backend
```bash
cd docuwise/backend
npm run dev
```

You should see:
```
🚀 DocuWise API running on http://localhost:5000
📦 Environment: development
✅ MongoDB connected: 127.0.0.1
```

### Terminal 2 — Frontend
```bash
cd docuwise/frontend
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in 300ms
  ➜  Local:   http://localhost:5173/
```

### Open the app
Navigate to: **http://localhost:5173**

---

## Step 7 — Test the full workflow

### Via the UI

1. Click **Get Started** on the landing page
2. **Sign up** with an email and password (min 6 characters)
3. You'll be redirected to the **Dashboard**
4. Click **Analyse** in the sidebar or navbar
5. **Upload** a `.txt`, `.pdf`, or `.docx` file via drag-drop or file picker
6. **Select an analysis mode** (or leave on "All" for full analysis)
7. Click **Analyse document** and wait 5–15 seconds
8. View results: summary, sentiment bars, categories, entities, keywords, readability
9. **Ask questions** about the document using the Q&A chatbot
10. **Select any text** in the document preview to translate or web-search it

### Via API (Postman / Thunder Client / Hoppscotch)

#### Import the collection
1. Open Postman (or Thunder Client in VS Code, or hoppscotch.io)
2. Import the file: `docs/docuwise.postman_collection.json`
3. The collection includes all endpoints pre-configured

#### Quick test workflow
```
1. POST /api/auth/register     → create your account
2. POST /api/auth/login        → get your JWT token
3. POST /api/documents/upload  → upload a .txt/.pdf/.docx file (form-data, key: "file")
                                 → copy the returned documentId
4. POST /api/analysis/run      → body: { "documentId": "<id>", "mode": "all" }
                                 → copy the returned analysisId
5. GET  /api/analysis/:id      → poll every 2–3s until status = "completed"
6. POST /api/analysis/:id/qa   → body: { "question": "What is this about?" }
```

#### Advanced features
```
# Batch analysis (Pro/Enterprise)
POST /api/analysis/batch       → body: { "documentIds": ["id1", "id2"], "mode": "all" }

# Document comparison
POST /api/comparisons          → body: { "documentAId": "<id>", "documentBId": "<id>" }

# Comments
POST /api/comments             → body: { "documentId": "<id>", "content": "Nice doc!" }

# Collaborators
PATCH /api/documents/:id/collaborators → body: { "collaborators": [{ "name": "Bob", "email": "bob@example.com", "role": "editor" }] }
```

#### Thunder Client (VS Code)
1. Install the **Thunder Client** extension
2. Click the Thunder icon in the sidebar
3. **Collections** → **Import** → select `docs/docuwise.postman_collection.json`
4. Set the `token` header after login: `Authorization: Bearer <your-jwt-token>`

#### Hoppscotch (browser)
1. Go to https://hoppscotch.io
2. Click **Collections** → **Import** → paste the JSON content
3. Set `baseUrl = http://localhost:5000` in Environments

---

## Step 8 — Build for production

### Backend
```bash
cd backend

# Using Node directly
NODE_ENV=production node server.js

# Or use PM2 (recommended for production)
npm install -g pm2
pm2 start server.js --name docuwise-api
pm2 save
pm2 startup
```

### Frontend
```bash
cd frontend
npm run build
# Builds to frontend/dist/
# Deploy dist/ folder to Vercel, Netlify, Cloudflare Pages, or any static host
```

### Deploy frontend to Vercel
```bash
npm install -g vercel
cd frontend
vercel
# Follow prompts
# Set environment variable: VITE_API_URL = https://your-backend-url.com
```

### Production environment variables

Update `backend/.env` for production:
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/docuwise
FRONTEND_URL=https://your-frontend-domain.com
JWT_SECRET=<a-very-strong-random-secret>
```

---

## API Endpoints Reference

### Authentication — `/api/auth`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | ✗ | Create account (firstName, lastName, email, password) |
| POST | `/login` | ✗ | Login (email, password) → JWT token |
| GET | `/me` | ✓ | Get current user profile |
| PATCH | `/me` | ✓ | Update profile (firstName, lastName, defaultLanguage, notifications, privacy) |
| POST | `/api-key` | ✓ | Generate new API key |

### Documents — `/api/documents`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/upload` | ✓ | Upload file (multipart form-data, field: "file") |
| GET | `/` | ✓ | List documents (query: page, limit, type) |
| GET | `/:id` | ✓ | Get single document with extracted text |
| PATCH | `/:id/collaborators` | ✓ | Update collaborators array (max 3) |
| DELETE | `/:id` | ✓ | Delete document + associated analyses + file on disk |

### Analysis — `/api/analysis`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/run` | ✓ | Start analysis (documentId, mode, language) → 202 |
| POST | `/batch` | ✓ | Batch analyse (documentIds[], mode, language) — Pro/Enterprise only |
| POST | `/batch/insights` | ✓ | Generate cross-document insights (files[], analysisType) |
| GET | `/` | ✓ | List user's analyses (query: page, limit, status) |
| GET | `/:id` | ✓ | Get analysis result (auto-repairs missing data) |
| POST | `/:id/qa` | ✓ | Ask a question about the document |
| POST | `/:id/selection` | ✓ | Translate or web-search selected text |
| GET | `/activity` | ✓ | Paginated activity feed (query: page, limit, status, mode, dateFrom, dateTo) |
| GET | `/activity/stream` | ✓ | SSE real-time activity stream |
| GET | `/activity/stats` | ✓ | Dashboard stats (totals, today's counts, avg processing time, by mode/status) |

### Comparisons — `/api/comparisons`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | ✓ | Compare two documents (documentAId, documentBId) |
| GET | `/` | ✓ | List user's comparisons |
| GET | `/:id` | ✓ | Get comparison result |
| DELETE | `/:id` | ✓ | Delete comparison |

### Comments — `/api/comments`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | ✓ | Add comment (documentId, content, parentComment?) |
| GET | `/` | ✓ | List comments for document (query: documentId) |
| PATCH | `/:id` | ✓ | Edit comment content |
| PATCH | `/:id/resolve` | ✓ | Toggle resolve/unresolve |
| DELETE | `/:id` | ✓ | Delete comment |
| POST | `/:id/reaction` | ✓ | Add emoji reaction (emoji: 👍 👎 ❓ ✅) |

### Collaboration — `/api/collab`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/:documentId/events` | ✓ | List collaboration events for document |
| GET | `/:documentId/summary` | ✓ | Get collaboration summary stats |
| GET | `/:documentId/stream` | ✓ | SSE real-time collaboration event stream |

---

## Rate Limits

| Scope | Window | Max Requests |
|-------|--------|--------------|
| General API | 15 min | 100 |
| Auth (login/register) | 15 min | 10 |
| Analysis | 1 min | 10 |
| Comments | 1 min | 30 |
| Collaboration | 1 min | 60 |

---

## Folder structure at a glance

```
docuwise/
├── frontend/src/
│   ├── pages/               ← LandingPage, DashboardPage, AnalysePage,
│   │                            PricingPage, ApiPage, SettingsPage, InfoPage
│   ├── components/
│   │   ├── Layout/          ← Navbar, Sidebar, AppFooter, ActivityBell
│   │   ├── Auth/            ← AuthModal
│   │   ├── Dashboard/       ← StatsRow, DocTable, ToolGuideModel
│   │   ├── Analysis/        ← UploadZone, ModeSelector, ResultPanel,
│   │   │                        SentimentBars, EntityList, QAChat
│   │   ├── Batch/           ← BatchUploadWorkspace
│   │   ├── Comparison/      ← ComparisonSetup, ComparisonResult, ComparisonHistory
│   │   ├── Collaboration/   ← CommentThread, CommentInput, CollabEventFeed,
│   │   │                        CollabSummaryBar, RolePermissionsInfo
│   │   └── UI/              ← Modal
│   ├── store/               ← authStore, documentStore, activityStore,
│   │                            comparisonStore, collabStore (all Zustand)
│   ├── services/            ← api, authService, documentService, analysisService,
│   │                            comparisonService, commentService, collabService
│   └── utils/               ← formatters, validators
│
└── backend/src/
    ├── models/              ← User, Document, Analysis, Comparison, Comment, CollabEvent
    ├── controllers/         ← authController, documentController, analysisController,
    │                            comparisonController, commentController, collabController
    ├── routes/              ← auth, documents, analysis, comparison, comments, collab, index
    ├── middleware/           ← auth (JWT), upload (Multer), rateLimit, collaboratorAccess, errorHandler
    ├── services/
    │   ├── openaiService.js          ← GPT-4o-mini: summarise, sentiment, keywords, translate, Q&A, compare, batch insights, readability
    │   ├── huggingfaceService.js     ← BERT: zero-shot categorise, NER entity extraction
    │   ├── fileService.js            ← Extract text from .txt / .pdf / .docx
    │   └── analysisOrchestrator.js   ← Coordinate all AI tasks in parallel
    ├── config/              ← db.js (MongoDB connection)
    └── utils/               ← asyncHandler, apiResponse
```

---

## Common issues

### "MongoDB connection failed"
- **Windows:** Ensure MongoDB service is running — open Services (Win+R → `services.msc`) and look for "MongoDB Server"
- **macOS:** `brew services list | grep mongodb`
- **Linux:** `sudo systemctl status mongod`
- Check your `MONGODB_URI` in `.env` has no spaces or typos
- If using Atlas, ensure your IP is whitelisted under Network Access

### "Cannot find module 'openai'" (or any dependency)
```bash
cd backend && npm install
cd ../frontend && npm install
```

### "CORS error" in browser
- Make sure `FRONTEND_URL=http://localhost:5173` in `backend/.env`
- Restart the backend after changing `.env`
- Make sure the frontend is actually running on port 5173

### File upload fails
- Backend auto-creates an `uploads/` folder on first startup
- Check file is `.txt`, `.pdf`, or `.docx` (no other formats are supported)
- Check file size is under 50MB (configurable via `MAX_FILE_SIZE_MB`)

### "Analysis stuck at processing"
- Check your `OPENAI_API_KEY` is valid and has credits
- The app uses fallback logic if both OpenAI and HuggingFace are unavailable
- Check the backend terminal for error logs

### Port already in use

**macOS / Linux:**
```bash
lsof -ti:5000 | xargs kill -9   # Kill port 5000
lsof -ti:5173 | xargs kill -9   # Kill port 5173
```

**Windows (PowerShell):**
```powershell
netstat -ano | findstr :5000     # Find the PID
taskkill /PID <pid> /F           # Kill it
```

### SSE / real-time features not working
- SSE (Server-Sent Events) requires a persistent HTTP connection
- Some proxies (nginx, Cloudflare) may buffer or timeout SSE connections
- In production, configure your reverse proxy to disable buffering for `/api/analysis/activity/stream` and `/api/collab/*/stream`

---

## Tech stack recap

| Layer | Technology |
|-------|------------|
| Frontend framework | React 18 + Vite 5 |
| Styling | TailwindCSS 3 |
| State management | Zustand (5 stores) |
| HTTP client | Axios |
| Routing | React Router v6 |
| Icons | Lucide React |
| Notifications | react-hot-toast |
| File upload UX | react-dropzone |
| Backend framework | Node.js + Express 4 |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT + bcryptjs |
| File parsing | pdf-parse, mammoth |
| AI — GPT | OpenAI SDK (gpt-4o-mini) |
| AI — BERT | HuggingFace Inference API |
| Translation | LibreTranslate (optional) + OpenAI fallback |
| File uploads | Multer |
| Security | Helmet, CORS, express-rate-limit |
| Logging | Morgan |
| Testing | Jest, Supertest |
| API testing | Postman / Thunder Client / Hoppscotch |
