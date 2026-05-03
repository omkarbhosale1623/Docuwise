# DocuWise — AI-Powered Document Intelligence Platform

DocuWise is a full-stack web application that uses **GPT-4o** and **HuggingFace BERT** to analyse, summarise, compare, and collaborate on documents. Upload any `.txt`, `.pdf`, or `.docx` file and get instant AI-driven insights including sentiment analysis, entity extraction, keyword detection, readability scoring, and multi-language translation — all from a single dashboard.

---

## ✨ Key Features

### 📄 Document Analysis
- **Multi-mode analysis** — Summarisation, Sentiment, Categorisation, or run all at once
- **Entity extraction** — Detects people, organisations, locations, dates, and metrics (via HuggingFace BERT NER)
- **Keyword detection** — Surfaces the most important phrases in each document
- **Readability scoring** — Flesch-Kincaid grade-level assessment
- **Inline text highlighting** — Colour-coded sentiment and entity markers in the document preview
- **Selection actions** — Select any text to instantly translate it or web-search it

### 🤖 Document Q&A
- **Conversational chatbot** — Ask natural-language questions about any analysed document
- **Persistent history** — Q&A sessions are saved per analysis

### 🔀 Document Comparison
- **Side-by-side comparison** — Compare two documents for similarity, sentiment divergence, keyword overlap, and structural differences
- **AI-generated diff summary** — GPT produces a structured comparison with a 0–100 similarity score

### 📊 Batch Processing
- **Multi-document batch analysis** — Analyse multiple documents in parallel (Pro/Enterprise plans)
- **Batch insights** — AI-generated cross-document trends, themes, and recommendations

### 👥 Collaboration
- **Collaborators** — Add up to 3 collaborators per document with role-based access (editor/viewer)
- **Threaded comments** — Add comments with nested replies, emoji reactions (👍 👎 ❓ ✅), and resolve workflows
- **AI comment suggestions** — Contextual AI-generated reply suggestions
- **Real-time activity feed** — SSE-powered collaboration event stream with live updates

### 🌐 Multi-Language Support
- **12 languages** — Translate analysis output into Arabic, Chinese, French, German, Hindi, Italian, Japanese, Korean, Portuguese, Russian, and Spanish
- **LibreTranslate fallback** — Optional self-hosted translation when OpenAI is unavailable

### 📈 Dashboard & Activity
- **Stats overview** — Total documents, analyses completed, processing status, and average processing time
- **Activity stream** — Real-time SSE-powered feed of all analysis events with status/mode/date filtering
- **Document library** — Grid and table views with search, sort, and pagination

### ⚙️ User Settings
- **Profile management** — Update name, language preference, and notification settings
- **Privacy controls** — Auto-delete uploaded files after analysis, toggle history saving
- **API key generation** — Generate personal API keys for programmatic access

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 · Vite 5 · TailwindCSS 3 |
| State | Zustand (5 stores) |
| HTTP Client | Axios |
| Routing | React Router v6 |
| Icons | Lucide React |
| Notifications | react-hot-toast |
| File Upload UX | react-dropzone |
| Backend | Node.js · Express 4 |
| Database | MongoDB · Mongoose 8 |
| Auth | JWT · bcryptjs |
| File Parsing | pdf-parse · mammoth |
| AI — GPT | OpenAI SDK (gpt-4o-mini) |
| AI — BERT | HuggingFace Inference API |
| Translation | LibreTranslate (optional) · OpenAI fallback |
| Upload | Multer |
| Security | Helmet · CORS · express-rate-limit |
| Logging | Morgan |
| Testing | Jest · Supertest |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** ≥ 18.x
- **MongoDB** ≥ 6.x (local) or a MongoDB Atlas cluster
- **OpenAI API key** — [Get one here](https://platform.openai.com/api-keys)
- **HuggingFace token** _(optional)_ — [Get one here](https://huggingface.co/settings/tokens)

### 1. Clone & install

```bash
git clone <your-repo-url>
cd docuwise

# Backend
cd backend
cp .env.example .env        # ← fill in your keys
npm install

# Frontend
cd ../frontend
cp .env.example .env.local
npm install
```

### 2. Configure `.env`

Open `backend/.env` and set at minimum:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/docuwise
JWT_SECRET=<a-random-string-at-least-32-chars>
OPENAI_API_KEY=sk-your-key-here
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

> See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed step-by-step instructions, production deployment, API testing, and troubleshooting.

---

## 📁 Project Structure

```
docuwise/
├── frontend/          React + Vite + TailwindCSS SPA
│   └── src/
│       ├── pages/           7 pages (Landing, Dashboard, Analyse, Pricing, API, Settings, Info)
│       ├── components/      8 component groups (Analysis, Auth, Batch, Collaboration, Comparison, Dashboard, Layout, UI)
│       ├── store/           5 Zustand stores (auth, document, activity, comparison, collab)
│       ├── services/        8 API service modules
│       └── utils/           Formatters & validators
│
├── backend/           Node.js + Express REST API
│   └── src/
│       ├── models/          6 Mongoose schemas (User, Document, Analysis, Comparison, Comment, CollabEvent)
│       ├── controllers/     6 controllers
│       ├── routes/          7 route files (auth, documents, analysis, comparisons, comments, collab, index)
│       ├── middleware/      5 middlewares (auth, upload, rateLimit, errorHandler, collaboratorAccess)
│       ├── services/        4 services (openaiService, huggingfaceService, fileService, analysisOrchestrator)
│       └── utils/           asyncHandler, apiResponse
│
└── docs/              Postman collection for API testing
```

> See [FILE_STRUCTURE.md](./FILE_STRUCTURE.md) for a complete file-by-file breakdown with descriptions.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Login, get JWT |
| `GET` | `/api/auth/me` | Get current user |
| `PATCH` | `/api/auth/me` | Update profile |
| `POST` | `/api/auth/api-key` | Generate API key |
| `POST` | `/api/documents/upload` | Upload .txt/.pdf/.docx |
| `GET` | `/api/documents` | List user documents |
| `GET` | `/api/documents/:id` | Get single document |
| `PATCH` | `/api/documents/:id/collaborators` | Manage collaborators |
| `DELETE` | `/api/documents/:id` | Delete document + analyses |
| `POST` | `/api/analysis/run` | Run AI analysis |
| `GET` | `/api/analysis` | List analyses |
| `GET` | `/api/analysis/:id` | Get analysis result |
| `POST` | `/api/analysis/:id/qa` | Document Q&A |
| `POST` | `/api/analysis/:id/selection` | Translate or search selected text |
| `POST` | `/api/analysis/batch` | Batch analyse multiple docs |
| `POST` | `/api/analysis/batch/insights` | Cross-document insights |
| `GET` | `/api/analysis/activity` | Paginated activity feed |
| `GET` | `/api/analysis/activity/stream` | SSE real-time stream |
| `GET` | `/api/analysis/activity/stats` | Dashboard stats |
| `POST` | `/api/comparisons` | Compare two documents |
| `GET` | `/api/comparisons` | List comparisons |
| `GET` | `/api/comparisons/:id` | Get comparison result |
| `DELETE` | `/api/comparisons/:id` | Delete comparison |
| `POST` | `/api/comments` | Add comment |
| `GET` | `/api/comments` | List comments for document |
| `PATCH` | `/api/comments/:id` | Edit comment |
| `PATCH` | `/api/comments/:id/resolve` | Resolve/unresolve comment |
| `DELETE` | `/api/comments/:id` | Delete comment |
| `POST` | `/api/comments/:id/reaction` | Add emoji reaction |
| `GET` | `/api/collab/:documentId/events` | Collaboration event log |
| `GET` | `/api/collab/:documentId/summary` | Collaboration summary |
| `GET` | `/api/collab/:documentId/stream` | SSE collab event stream |

---

## 📝 License

This project is proprietary. All rights reserved.
