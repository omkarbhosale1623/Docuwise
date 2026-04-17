# DocuWise — Complete Setup Guide

## Prerequisites — install these first

| Tool | Version | Download |
|------|---------|----------|
| Node.js | >= 18.x | https://nodejs.org |
| MongoDB | >= 6.x (local) OR Atlas (cloud) | https://mongodb.com |
| Git | any | https://git-scm.com |

---

## Step 1 — Get your API keys

### OpenAI API key
1. Go to https://platform.openai.com/api-keys
2. Click **Create new secret key**
3. Copy and save it — you'll need it in `.env`

### HuggingFace token
1. Go to https://huggingface.co/settings/tokens
2. Click **New token** → select **Read** role
3. Copy and save it

> **Note:** The app works without these keys in development — it will use fallback logic for categorisation and entity extraction. But you'll need the OpenAI key for summarisation and Q&A.

---

## Step 2 — Set up MongoDB

### Option A: Local MongoDB (recommended for dev)
```bash
# macOS (Homebrew)
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0

# Ubuntu / Debian
sudo apt-get install -y mongodb-org
sudo systemctl start mongod

# Windows — download installer from mongodb.com
```
Local connection string: `mongodb://127.0.0.1:27017/docuwise`

### Option B: MongoDB Atlas (cloud — free tier available)
1. Go to https://cloud.mongodb.com
2. Create a free cluster
3. Under **Database Access** — create a user with password
4. Under **Network Access** — add `0.0.0.0/0` (allow all IPs for dev)
5. Click **Connect** → **Connect your application**
6. Copy the connection string, replace `<password>` with your password

---

## Step 3 — Clone / extract the project

```bash
# If using the zip download:
unzip docuwise.zip
cd docuwise

# If using git:
git clone <your-repo-url>
cd docuwise
```

Your folder should look like:
```
docuwise/
├── frontend/
├── backend/
├── docs/
├── README.md
└── FILE_STRUCTURE.md
```

---

## Step 4 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/docuwise

JWT_SECRET=pick_any_long_random_string_here_min_32_chars

OPENAI_API_KEY=sk-your-key-here
HUGGINGFACE_API_TOKEN=hf_your-token-here

UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=50

FRONTEND_URL=http://localhost:5173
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
Vite's proxy config in `vite.config.js` automatically forwards `/api` requests to the backend.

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

## Step 7 — Test the API with Postman / Thunder Client / Hoppscotch

### Import the collection
1. Open Postman (or Thunder Client in VS Code, or hoppscotch.io)
2. Import the file: `docs/docuwise.postman_collection.json`
3. The collection includes all endpoints pre-configured

### Quick test workflow
```
1. POST /api/auth/register    → create your account
2. POST /api/auth/login       → get your JWT token (auto-saved as {{token}})
3. POST /api/documents/upload → upload a .txt/.pdf/.docx file
                                 → copy the returned documentId
4. POST /api/analysis/run     → body: { documentId, mode: "all" }
                                 → copy the returned analysisId
5. GET  /api/analysis/:id     → poll every 2-3s until status = "completed"
6. POST /api/analysis/:id/qa  → body: { question: "What is this about?" }
```

### Thunder Client (VS Code)
1. Install the **Thunder Client** extension
2. Click the Thunder icon in the sidebar
3. **Collections** → **Import** → select `docs/docuwise.postman_collection.json`
4. Set environment variable `token` after login

### Hoppscotch (browser)
1. Go to https://hoppscotch.io
2. Click **Collections** → **Import** → paste the JSON content
3. Set `baseUrl = http://localhost:5000` in Environments

---

## Step 8 — Build for production

### Backend
```bash
cd backend
NODE_ENV=production node server.js
# Or use PM2:
npm install -g pm2
pm2 start server.js --name docuwise-api
```

### Frontend
```bash
cd frontend
npm run build
# Builds to frontend/dist/
# Deploy dist/ to Vercel, Netlify, or any static host
```

### Deploy to Vercel (frontend)
```bash
npm install -g vercel
cd frontend
vercel
# Follow prompts — set VITE_API_URL to your backend URL
```

---

## Folder structure at a glance

```
docuwise/
├── frontend/src/
│   ├── pages/          ← LandingPage, DashboardPage, AnalysePage,
│   │                       PricingPage, ApiPage, SettingsPage
│   ├── components/
│   │   ├── Layout/     ← Navbar, Sidebar
│   │   ├── Auth/       ← AuthModal
│   │   └── Analysis/   ← UploadZone, ModeSelector, ResultPanel,
│   │                       SentimentBars, EntityList, QAChat
│   ├── store/          ← authStore (Zustand), documentStore (Zustand)
│   ├── services/       ← api.js (axios), authService, documentService,
│   │                       analysisService
│   └── utils/          ← formatters, validators
│
└── backend/src/
    ├── models/         ← User, Document, Analysis (Mongoose schemas)
    ├── controllers/    ← authController, documentController, analysisController
    ├── routes/         ← auth.js, documents.js, analysis.js
    ├── middleware/     ← auth (JWT), upload (Multer), rateLimit, errorHandler
    ├── services/
    │   ├── openaiService.js         ← GPT-4o: summarise, sentiment, keywords, Q&A
    │   ├── huggingfaceService.js    ← BERT: categorise, NER entities
    │   ├── fileService.js           ← extract text from txt/pdf/docx
    │   └── analysisOrchestrator.js  ← coordinate all AI in parallel
    └── config/         ← db.js (MongoDB connection)
```

---

## Common issues

### "MongoDB connection failed"
- Make sure MongoDB is running: `brew services list | grep mongodb` (macOS)
- Check your `MONGODB_URI` in `.env` has no spaces

### "Cannot find module 'openai'"
```bash
cd backend && npm install
```

### "CORS error" in browser
- Make sure `FRONTEND_URL=http://localhost:5173` in backend `.env`
- Restart the backend after changing `.env`

### File upload fails
- Backend creates an `uploads/` folder automatically
- Check file is `.txt`, `.pdf`, or `.docx`
- Check file size is under 50MB

### "Analysis stuck at processing"
- Check your `OPENAI_API_KEY` is valid
- The app uses fallback logic if HuggingFace is unavailable
- Check backend terminal for error logs

### Port already in use
```bash
# Kill port 5000
lsof -ti:5000 | xargs kill -9
# Kill port 5173
lsof -ti:5173 | xargs kill -9
```

---

## Tech stack recap

| Layer | Technology |
|-------|-----------|
| Frontend framework | React 18 + Vite |
| Styling | TailwindCSS 3 |
| State management | Zustand |
| HTTP client | Axios |
| Routing | React Router v6 |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt |
| File parsing | pdf-parse, mammoth |
| AI — GPT | OpenAI SDK (gpt-4o-mini) |
| AI — BERT | HuggingFace Inference API |
| File uploads | Multer |
| API testing | Postman / Thunder Client / Hoppscotch |
