# Chat-Electron: Multi-Provider AI Chat Desktop App

## Overview

A local-first Electron desktop application for chatting with AI models from multiple providers. Glass-morphism UI, full i18n (11 languages with RTL), responsive from 280px, with Three.js/GSAP animations.

## Tech Stack

- **Runtime:** Electron 33+ (Chromium + Node.js)
- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** styled-components (Glass-Morphism Design System)
- **Animation:** GSAP (UI transitions, Theme Toggle) + Three.js (Splash, Lock, Chat background)
- **Database:** better-sqlite3 + drizzle-orm (typed, migrations, FTS5)
- **State:** Zustand (lightweight, TypeScript-first)
- **Testing:** Vitest + React Testing Library + Playwright (E2E)
- **i18n:** i18next + react-i18next (DE default, 11 languages, RTL)
- **Build:** electron-builder (Windows NSIS + Linux AppImage/deb)

## Architecture

### Process Model

```
Main Process (Node.js)
├── SQLite Database (better-sqlite3 + drizzle-orm)
├── API-Key Vault (Electron safeStorage → OS Keychain)
├── AI Provider Manager (streaming HTTP clients)
├── File Manager (attachments in userData/)
├── Auth Manager (PIN / Password / Biometrics)
└── IPC Bridge (contextBridge, typed channels)

Renderer Process (React + Vite)
├── Chat UI (Markdown, Code, Attachments, Voice)
├── Three.js Canvas (dezenter animierter Hintergrund, toggle-bar)
├── Settings / Provider Configuration
├── Token Dashboard (Charts, Budgets)
└── Lock Screen (Three.js + Auth)

Splash Window (separate BrowserWindow)
└── Progress Bar + Three.js Animation + Status Text
```

### Project Structure

```
chat-electron/
├── electron/                  # Main Process
│   ├── main.ts               # App entry, window management
│   ├── preload.ts            # contextBridge API
│   ├── splash.ts             # Splash window manager
│   ├── database/
│   │   ├── schema.ts         # drizzle schema
│   │   ├── migrations/       # SQL migrations
│   │   └── index.ts          # DB connection + FTS5
│   ├── providers/
│   │   ├── base.ts           # Abstract provider
│   │   ├── openai.ts
│   │   ├── anthropic.ts
│   │   ├── google.ts
│   │   ├── groq.ts
│   │   └── custom.ts
│   ├── security/
│   │   ├── keyVault.ts       # safeStorage wrapper
│   │   ├── auth.ts           # PIN/Password/Biometrics
│   │   └── crypto.ts         # bcrypt hashing
│   └── ipc/
│       ├── channels.ts       # Typed IPC channel definitions
│       ├── chatHandlers.ts
│       ├── providerHandlers.ts
│       ├── authHandlers.ts
│       └── settingsHandlers.ts
├── src/                       # Renderer (React)
│   ├── components/
│   │   ├── ui/               # Glass buttons, inputs, cards, modals
│   │   ├── chat/             # MessageBubble, ChatInput, ChatList
│   │   ├── sidebar/          # Sidebar, SearchBar, ChatItem
│   │   ├── settings/         # ProviderConfig, BudgetConfig, etc.
│   │   ├── dashboard/        # TokenChart, BudgetWidget, CostTable
│   │   ├── lock/             # LockScreen, PinInput, BiometricPrompt
│   │   ├── splash/           # SplashProgress (for splash window)
│   │   └── shared/           # ThemeToggle, LanguageSelector
│   ├── features/
│   │   ├── chat/             # Chat feature logic
│   │   ├── providers/        # Provider management
│   │   ├── tokens/           # Token tracking
│   │   └── auth/             # Lock screen logic
│   ├── hooks/
│   │   ├── useChat.ts
│   │   ├── useProviders.ts
│   │   ├── useTokens.ts
│   │   ├── useAuth.ts
│   │   └── useTheme.ts
│   ├── stores/
│   │   ├── chatStore.ts
│   │   ├── providerStore.ts
│   │   ├── settingsStore.ts
│   │   └── uiStore.ts
│   ├── styles/
│   │   ├── theme.ts          # Light/Dark theme tokens
│   │   ├── GlobalStyles.ts   # Reset, base styles
│   │   ├── glass.ts          # Glass-morphism mixins
│   │   └── rtl.ts            # RTL utilities
│   ├── i18n/
│   │   ├── index.ts          # i18next config
│   │   └── locales/          # de, en, fr, nl, it, es, tr, zh, ru, ar, he
│   ├── three/
│   │   ├── SplashScene.ts    # Splash animation
│   │   ├── LockScene.ts      # Lock screen animation
│   │   └── BackgroundScene.ts # Chat background particles
│   └── App.tsx
├── splash/                    # Standalone splash HTML
│   └── index.html
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── resources/                 # Icons, LICENSE for installer
├── docs/plans/
└── package.json
```

## Security Architecture

### API Key Storage
- Keys encrypted via Electron `safeStorage` (uses OS keychain: Windows Credential Manager / Linux libsecret)
- Keys NEVER leave Main Process — Renderer requests via typed IPC
- Key deletion/modification requires confirmation dialog (styled to match design)

### Authentication (Lock Screen)
- Optional, user-configurable in Settings
- Methods (user chooses one):
  - **PIN** (4-8 digits): bcrypt-hashed, stored in SQLite
  - **Password** (arbitrary length): bcrypt-hashed, stored in SQLite
  - **Biometrics**: Windows Hello / Linux polkit via Electron APIs
- Triggers:
  - Manual: Lock button in sidebar
  - Auto: After configurable inactivity (1-60 minutes)
- Lock screen is an overlay (not a separate window), with Three.js background

### Process Isolation
- `nodeIntegration: false`, `contextIsolation: true`
- contextBridge exposes only typed, explicit IPC methods
- No remote module, no `eval()`

## UI/UX Design

### Glass-Morphism System
- Backdrop blur: `backdrop-filter: blur(20px)`
- Cards: `rgba(255,255,255,0.08)` (dark) / `rgba(255,255,255,0.7)` (light)
- Borders: `1px solid rgba(255,255,255,0.12)` with gradient accents
- Shadows: Multi-layer (inner + outer glow)
- Accent: Gradient-based (Cyan → Violet)

### Responsive Strategy
- **Mobile-first** from 280px
- Breakpoints: 280px (min), 480px, 768px, 1024px, 1440px
- < 768px: Sidebar becomes hamburger menu (GSAP slide-in), full-width chat
- CSS Container Queries + Media Queries

### Theme Toggle
- Circular button (Sun ↔ Moon morph)
- GSAP animation: rotation + color morph + path transition
- Smooth full-UI gradient transition (300ms)

### Accessibility (WCAG 2.1 AA)
- Contrast ratio ≥ 4.5:1 in both themes
- `aria-*` attributes on all interactive elements
- Full keyboard navigation (Tab, Enter, Escape)
- `prefers-reduced-motion`: disables Three.js + GSAP animations
- `prefers-color-scheme`: initial theme detection
- Screen reader labels on all icons
- Visible focus ring in both themes

### RTL Support
- `dir="rtl"` + `direction: rtl` for Arabic/Hebrew
- styled-components `rtl()` helper for padding/margin flipping
- Sidebar switches to right side in RTL
- Directional icons get mirrored

### Internationalization
- Default: German (de)
- Supported: en, fr, nl, it, es, tr, zh, ru, ar, he
- i18next with namespace-based translation files
- Date/number formatting via Intl API

## Features

### Chat System
- Create new chats (auto-title from first message)
- Chat list in sidebar, sorted by last activity
- Global full-text search across all chats (SQLite FTS5)
- Streaming responses with typing indicator
- Markdown rendering (react-markdown + rehype) with syntax highlighting (Prism)
- Code blocks with copy button + language label
- Image/file attachments (drag & drop + button), stored in `userData/attachments/`
- Model switching per chat

### Voice
- Speech-to-Text: Web Speech API (free, browser-integrated)
- Text-to-Speech: Web Speech API with voice selection
- Microphone button with GSAP pulse animation during recording

### AI Providers

**Pre-configured (user adds API key only):**
- OpenAI (GPT-4o, GPT-4, GPT-3.5-turbo)
- Anthropic (Claude 4.5/4.6 Opus, Sonnet, Haiku)
- Google (Gemini 2.0, 1.5 Pro, Flash)
- Meta via Groq (Llama 3.x)

**Custom endpoints:**
- User configures: name, base URL, API version, auth header format
- Model list: manual entry or auto-fetch from `/models` endpoint
- Pricing: manual input for cost tracking

### Token Dashboard
- Overview charts (recharts library)
- Breakdown by: provider, model, time period (day/week/month)
- Budget system: monthly limit per provider, warning at 80%, stop at 100%
- CSV export
- Compact per-message token display in chat (input/output/cost)

### SplashScreen
- Separate small BrowserWindow (frameless, centered, ~400x300)
- Three.js animated scene (logo particles)
- Progress bar with status text: "Datenbank initialisieren...", "Plugins laden..."
- Auto-closes when main window is ready
- Independent from renderer — uses plain HTML + Three.js

### Settings
- Language selection (11 languages)
- Theme (Light / Dark / System)
- Lock screen configuration (method, timeout)
- AI Provider management (keys with security confirmation, custom endpoints)
- Token budget configuration
- Three.js background toggle
- Voice toggle
- Data export/import

## Data Model

```sql
-- Providers
CREATE TABLE providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('openai','anthropic','google','groq','custom')),
  base_url TEXT NOT NULL,
  api_version TEXT,
  is_active INTEGER DEFAULT 1,
  config JSON, -- additional provider-specific config
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Models
CREATE TABLE models (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  name TEXT NOT NULL,
  model_id TEXT NOT NULL, -- actual API model identifier
  context_window INTEGER,
  price_input REAL, -- per 1K tokens
  price_output REAL,
  capabilities JSON, -- {vision, function_calling, streaming}
  is_active INTEGER DEFAULT 1
);

-- Chats
CREATE TABLE chats (
  id TEXT PRIMARY KEY,
  title TEXT,
  provider_id TEXT REFERENCES providers(id),
  model_id TEXT REFERENCES models(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Messages
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('user','assistant','system')),
  content TEXT NOT NULL,
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  cost REAL DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- Attachments
CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  path TEXT NOT NULL -- relative to userData/attachments/
);

-- Token Usage (aggregated for dashboard)
CREATE TABLE token_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  model_id TEXT NOT NULL REFERENCES models(id),
  date TEXT NOT NULL, -- YYYY-MM-DD
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  cost REAL DEFAULT 0,
  UNIQUE(provider_id, model_id, date)
);

-- Budgets
CREATE TABLE budgets (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  monthly_limit REAL NOT NULL,
  warning_threshold REAL DEFAULT 0.8 -- percentage
);

-- Settings
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value JSON NOT NULL
);

-- FTS5 for global search
CREATE VIRTUAL TABLE messages_fts USING fts5(
  content, chat_id UNINDEXED,
  content='messages', content_rowid='rowid'
);
```

## Installation

- electron-builder with:
  - **Windows:** NSIS installer with MIT license acceptance screen
  - **Linux:** AppImage + .deb with license in metadata
- MIT License displayed and must be accepted before installation proceeds
