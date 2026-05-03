# DocuWise — File Structure

> Complete file-by-file breakdown of the current codebase.

```
docuwise/
├── README.md                              # Project overview, features, quick start
├── FILE_STRUCTURE.md                      # This file — complete tree with descriptions
├── SETUP_GUIDE.md                         # Step-by-step setup, deployment & troubleshooting
├── .gitignore                             # Git ignore rules
│
├── docs/
│   └── docuwise.postman_collection.json   # Postman/Thunder Client API collection
│
├── frontend/                              # React 18 + Vite 5 + TailwindCSS 3
│   ├── index.html                         # Vite entry HTML
│   ├── vite.config.js                     # Vite config (dev proxy → localhost:5000)
│   ├── tailwind.config.js                 # Tailwind theme (DM Sans/Serif fonts, custom colours)
│   ├── postcss.config.js                  # PostCSS config for Tailwind
│   ├── package.json                       # Frontend dependencies & scripts
│   ├── .env.example                       # VITE_API_URL placeholder
│   └── src/
│       ├── main.jsx                       # ReactDOM.createRoot entry + BrowserRouter + Toaster
│       ├── App.jsx                        # Route definitions + PrivateRoute guard
│       │
│       ├── styles/
│       │   └── index.css                  # Tailwind directives + global CSS variables
│       │
│       ├── services/
│       │   ├── index.js                   # Barrel export for all services
│       │   ├── api.js                     # Axios instance (auto-attach JWT, 401 redirect)
│       │   ├── authService.js             # login, register, getMe, updateMe
│       │   ├── documentService.js         # upload (with progress), list, get, delete, updateCollaborators
│       │   ├── analysisService.js         # run, batch, batchInsights, get, list, activity, activityStream (SSE), selectionAction, askQA
│       │   ├── comparisonService.js       # create, get, list, delete
│       │   ├── commentService.js          # add, list, edit, resolve, delete, react
│       │   └── collabService.js           # getEvents, getSummary, getStream (SSE)
│       │
│       ├── store/
│       │   ├── authStore.js               # Zustand — user, token, login/register/logout/fetchMe/updateProfile (persisted to localStorage)
│       │   ├── documentStore.js           # Zustand — documents, currentDoc, currentAnalysis, upload/delete/runAnalysis/pollAnalysis/fetchAnalyses
│       │   ├── activityStore.js           # Zustand — activity feed items, SSE stream, stats, filtering
│       │   ├── comparisonStore.js         # Zustand — comparisons, create/fetch/list/delete
│       │   └── collabStore.js             # Zustand — collaborators, comments, events, SSE stream, add/edit/resolve/delete/react
│       │
│       ├── utils/
│       │   ├── formatters.js              # formatDate, formatFileSize, truncateText, formatDuration
│       │   └── validators.js              # validateFile (type/size), validateEmail, validatePassword
│       │
│       ├── components/
│       │   ├── Layout/
│       │   │   ├── Navbar.jsx             # Sticky top nav — logo, nav links, auth state, AuthModal trigger
│       │   │   ├── Sidebar.jsx            # Dashboard sidebar — navigation, quick stats
│       │   │   ├── AppFooter.jsx          # Footer — links, branding
│       │   │   └── ActivityBell.jsx       # Notification bell with live activity count badge
│       │   │
│       │   ├── Auth/
│       │   │   └── AuthModal.jsx          # Login/Signup modal with form toggle
│       │   │
│       │   ├── Dashboard/
│       │   │   ├── StatsRow.jsx           # 4 metric cards (documents, analyses, completed, failed)
│       │   │   ├── DocTable.jsx           # Documents table with sort, delete, collaboration panel
│       │   │   └── ToolGuideModel.jsx     # Onboarding guide modal for new users
│       │   │
│       │   ├── Analysis/
│       │   │   ├── UploadZone.jsx         # Drag-drop file uploader with progress bar
│       │   │   ├── ModeSelector.jsx       # 3 analysis mode cards (Summarise, Sentiment, Categorise) + All
│       │   │   ├── ResultPanel.jsx        # Right sidebar — summary, sentiment bars, categories, entities, keywords, readability, translation
│       │   │   ├── SentimentBars.jsx      # Animated positive/negative/neutral bars
│       │   │   ├── EntityList.jsx         # Extracted entities grouped by type
│       │   │   └── QAChat.jsx             # Document Q&A chatbot with message history
│       │   │
│       │   ├── Batch/
│       │   │   └── BatchUploadWorkspace.jsx  # Multi-file batch upload, per-file analysis, cross-document insights
│       │   │
│       │   ├── Comparison/
│       │   │   ├── ComparisonSetup.jsx    # Select two documents to compare
│       │   │   ├── ComparisonResult.jsx   # Side-by-side comparison display (similarity, diff, insights)
│       │   │   └── ComparisonHistory.jsx  # List of past comparisons
│       │   │
│       │   ├── Collaboration/
│       │   │   ├── CommentThread.jsx      # Threaded comments with replies, reactions, resolve
│       │   │   ├── CommentInput.jsx       # Comment text input with submit
│       │   │   ├── CollabEventFeed.jsx    # Collaboration activity event log
│       │   │   ├── CollabSummaryBar.jsx   # Summary stats bar (collaborators, comments, events)
│       │   │   └── RolePermissionsInfo.jsx  # Role permissions explainer tooltip
│       │   │
│       │   └── UI/
│       │       └── Modal.jsx              # Reusable modal overlay component
│       │
│       └── pages/
│           ├── LandingPage.jsx            # Hero section + features + social proof + CTA
│           ├── DashboardPage.jsx          # Main workspace — stats, document library, batch, comparison, collaboration tabs
│           ├── AnalysePage.jsx            # Upload → mode selection → analysis results with highlighted preview + Q&A
│           ├── PricingPage.jsx            # Free / Pro / Enterprise plan cards
│           ├── ApiPage.jsx                # API documentation with code samples
│           ├── SettingsPage.jsx           # Profile, notifications, privacy, API key, plan info
│           └── InfoPage.jsx               # Dynamic informational content pages (/:slug)
│
└── backend/                               # Node.js + Express 4
    ├── package.json                       # Backend dependencies & scripts
    ├── .env.example                       # All env vars documented
    ├── server.js                          # Express app bootstrap — middleware chain, routes, health check, 404, error handler
    ├── uploads/                           # Auto-created — stores uploaded files on disk
    └── src/
        ├── config/
        │   └── db.js                      # Mongoose connection + disconnect listener
        │
        ├── models/
        │   ├── User.js                    # User schema — name, email, password (bcrypt), plan, monthlyUsage, apiKey, notifications, privacy
        │   ├── Document.js                # Document schema — file metadata, extractedText, wordCount, status, collaborators[], 30-day TTL index
        │   ├── Analysis.js                # Analysis schema — mode, status, summary, sentiment, categories, keywords, entities, readability, translation, qaHistory[], processingTimeMs
        │   ├── Comparison.js              # Comparison schema — documentA/B refs, results (summaryDiff, sentimentComparison, keywordOverlap, similarityScore, lengthDiff)
        │   ├── Comment.js                 # Comment schema — document ref, author, content, parentComment (threading), resolved, reactions[], aiSuggestion
        │   └── CollabEvent.js             # CollabEvent schema — document ref, actor, action enum, metadata, 90-day TTL index
        │
        ├── middleware/
        │   ├── auth.js                    # JWT verify (protect) + optional auth middleware
        │   ├── upload.js                  # Multer config — disk storage, UUID filenames, .txt/.pdf/.docx filter, size limit
        │   ├── rateLimit.js               # express-rate-limit — apiLimiter, authLimiter, analysisLimiter, commentLimiter, collabLimiter
        │   ├── collaboratorAccess.js      # Document ownership + collaborator role check middleware
        │   └── errorHandler.js            # Global error handler — Multer, Mongoose validation, duplicate key, generic
        │
        ├── controllers/
        │   ├── authController.js          # register, login, getMe, updateMe, generateApiKey
        │   ├── documentController.js      # uploadDocument, getDocuments, getDocument, deleteDocument, updateCollaborators
        │   ├── analysisController.js      # runAnalysis, getAnalysis, listAnalyses, askQuestion, batchAnalyse, batchInsights, getActivity, activityStream (SSE), activityStats, actOnSelection
        │   ├── comparisonController.js    # createComparison, getComparison, listComparisons, deleteComparison
        │   ├── commentController.js       # addComment, getComments, editComment, resolveComment, deleteComment, addReaction
        │   └── collabController.js        # getCollabEvents, getCollabSummary, getCollabStream (SSE)
        │
        ├── routes/
        │   ├── index.js                   # Mount all routers under /api + apply apiLimiter
        │   ├── auth.js                    # /api/auth/* — register, login, me, api-key (with express-validator)
        │   ├── documents.js               # /api/documents/* — CRUD + collaborators
        │   ├── analysis.js                # /api/analysis/* — run, batch, activity, QA, selection
        │   ├── comparison.js              # /api/comparisons/* — CRUD
        │   ├── comments.js                # /api/comments/* — CRUD + resolve + reactions
        │   └── collab.js                  # /api/collab/:documentId/* — events, summary, SSE stream
        │
        ├── services/
        │   ├── openaiService.js           # GPT-4o-mini — summarise, sentiment, keywords, translate, Q&A, batchInsights, compareDocuments, readabilityScore + all fallback implementations
        │   ├── huggingfaceService.js       # HuggingFace BERT — categorise (zero-shot), extractEntities (NER)
        │   ├── fileService.js             # Extract text from .txt (fs), .pdf (pdf-parse), .docx (mammoth)
        │   └── analysisOrchestrator.js    # Coordinate all AI services in parallel, save results to Analysis doc
        │
        └── utils/
            ├── asyncHandler.js            # Express async try/catch wrapper
            └── apiResponse.js             # sendSuccess / sendError response helpers
```
