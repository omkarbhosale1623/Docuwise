# DocuWise — Intelligent Document Analysis Platform

## Tech Stack
- **Frontend**: React.js, TailwindCSS, Vite
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose)
- **AI/NLP**: OpenAI GPT API, HuggingFace Transformers
- **Auth**: JWT + bcrypt

## Quick Start

### Prerequisites
- Node.js >= 18.x
- MongoDB (local or Atlas)
- OpenAI API key
- HuggingFace API token

### 1. Clone & install
```bash
git clone <repo>
cd docuwise
```

### 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env   # fill in your keys
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

### 4. Open browser
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Docs: http://localhost:5000/api-docs

## Testing with Thunder Client / Postman / Hoppscotch
Import the collection from `/docs/docuwise.postman_collection.json`

Base URL: `http://localhost:5000`

## Folder Structure
See FILE_STRUCTURE.md for complete breakdown.
