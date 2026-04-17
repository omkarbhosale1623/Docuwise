```
docuwise/
├── README.md
├── FILE_STRUCTURE.md
├── .gitignore
│
├── frontend/                          # React + Vite + TailwindCSS
│   ├── index.html                     # Vite entry HTML
│   ├── vite.config.js                 # Vite config (proxy to backend)
│   ├── tailwind.config.js             # Tailwind theme + DM fonts
│   ├── postcss.config.js
│   ├── package.json
│   ├── .env.example                   # VITE_API_URL=http://localhost:5000
│   └── src/
│       ├── main.jsx                   # ReactDOM.createRoot entry
│       ├── App.jsx                    # Router + layout shell
│       ├── styles/
│       │   └── index.css              # Tailwind directives + global CSS
│       ├── services/
│       │   ├── api.js                 # Axios instance (auth headers)
│       │   ├── authService.js         # login, register, logout
│       │   ├── documentService.js     # upload, list, delete
│       │   └── analysisService.js     # analyse, getResult, qa
│       ├── store/
│       │   ├── index.js               # Zustand store root
│       │   ├── authStore.js           # user, token, login/logout actions
│       │   └── documentStore.js       # documents, currentDoc, results
│       ├── hooks/
│       │   ├── useAuth.js             # auth guard hook
│       │   ├── useUpload.js           # drag-drop + progress logic
│       │   └── useAnalysis.js         # poll analysis status
│       ├── utils/
│       │   ├── formatters.js          # date, filesize, truncate
│       │   └── validators.js          # file type/size checks
│       ├── components/
│       │   ├── Layout/
│       │   │   ├── Navbar.jsx         # sticky nav, auth state
│       │   │   ├── Sidebar.jsx        # dashboard sidebar
│       │   │   └── Footer.jsx         # footer links
│       │   ├── Auth/
│       │   │   ├── AuthModal.jsx      # login/signup modal
│       │   │   ├── LoginForm.jsx      # email + password form
│       │   │   └── SignupForm.jsx     # registration form
│       │   ├── Dashboard/
│       │   │   ├── StatsRow.jsx       # 4 metric cards
│       │   │   ├── DocTable.jsx       # recent documents table
│       │   │   └── LibraryGrid.jsx    # card grid view
│       │   ├── Analysis/
│       │   │   ├── UploadZone.jsx     # drag-drop uploader
│       │   │   ├── ModeSelector.jsx   # 3 analysis mode cards
│       │   │   ├── DocViewer.jsx      # highlighted document body
│       │   │   ├── ResultPanel.jsx    # right-panel results
│       │   │   ├── SentimentBars.jsx  # animated bars
│       │   │   ├── EntityList.jsx     # extracted entities
│       │   │   └── QAChat.jsx         # document Q&A chatbot
│       │   └── UI/
│       │       ├── Button.jsx         # design system button
│       │       ├── Badge.jsx          # status badges
│       │       ├── Toast.jsx          # global toast
│       │       ├── Modal.jsx          # base modal
│       │       ├── Spinner.jsx        # loading spinner
│       │       └── ProgressBar.jsx    # upload progress
│       └── pages/
│           ├── LandingPage.jsx        # hero + features + pricing
│           ├── DashboardPage.jsx      # protected dashboard
│           ├── AnalysePage.jsx        # analysis + results
│           ├── PricingPage.jsx        # pricing plans
│           ├── ApiPage.jsx            # API docs page
│           └── SettingsPage.jsx       # user settings
│
└── backend/                           # Node.js + Express
    ├── package.json
    ├── .env.example                   # all env vars listed
    ├── server.js                      # Express app + startup
    └── src/
        ├── config/
        │   ├── db.js                  # Mongoose connection
        │   └── env.js                 # validated env exports
        ├── models/
        │   ├── User.js                # User schema (bcrypt, plan)
        │   ├── Document.js            # Document schema (s3/local path)
        │   └── Analysis.js            # Analysis schema (results JSON)
        ├── middleware/
        │   ├── auth.js                # JWT verify middleware
        │   ├── upload.js              # Multer config (txt/pdf/docx)
        │   ├── rateLimit.js           # express-rate-limit
        │   └── errorHandler.js        # global error handler
        ├── controllers/
        │   ├── authController.js      # register, login, me, logout
        │   ├── documentController.js  # upload, list, get, delete
        │   └── analysisController.js  # analyse, getResult, qa, batch
        ├── routes/
        │   ├── index.js               # mount all routers
        │   ├── auth.js                # /api/auth/*
        │   ├── documents.js           # /api/documents/*
        │   └── analysis.js            # /api/analysis/*
        ├── services/
        │   ├── openaiService.js       # GPT summarize, qa, sentiment
        │   ├── huggingfaceService.js  # HF BERT categorize, entities
        │   ├── fileService.js         # parse txt/pdf/docx to text
        │   └── analysisOrchestrator.js# coordinate all AI services
        └── utils/
            ├── asyncHandler.js        # try/catch wrapper
            └── apiResponse.js         # standard response shape
```
