# Multi-Model Chat

A desktop app for AI-powered conversations with multiple providers — built with Electron, React, and TypeScript.

## Features

**Chat**
- Real-time streaming responses
- File attachments (images, PDFs, DOCX)
- Chat export as PDF, CSV, JSON, or TXT
- Fork conversations and compare models (A/B)
- Automatic title generation and summarization
- System prompts (global and per chat)

**AI Providers**
- OpenAI (GPT-5.2, GPT-4o, o3, o4-mini, etc.)
- Anthropic (Claude Opus 4.6, Sonnet 4.6, Haiku 4.5)
- Google (Gemini 2.5 Pro, 2.5 Flash, 2.0 Flash)
- Groq (Llama 3.3 70B, DeepSeek R1, Mixtral)
- Ollama (local models: Llama, Mistral, Gemma)
- Custom providers (OpenAI-compatible endpoints)

**Voice**
- Voice input via microphone
- Text-to-speech (OpenAI, ElevenLabs, Groq, Google)
- Automatic read-aloud for responses

**Image Generation**
- DALL-E 3 (OpenAI)
- Gemini (Google)
- Media pool for managing generated media

**Usage Control**
- Token tracking per provider and model
- Monthly budget limits
- Cost overview with charts

**Security**
- API keys encrypted in OS keychain (DPAPI / Keychain)
- No plaintext key storage on disk
- PIN, password, or biometric lock
- Content Security Policy
- SSRF protection for custom provider URLs

**Other**
- 11 languages (DE, EN, FR, NL, IT, ES, TR, ZH, RU, AR, HE)
- Light, dark, and system theme
- 3D background (Three.js)
- Keyboard shortcuts
- Auto-updates via GitHub Releases
- Bulk import/export of chats (ZIP)

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18
- npm

## Installation

```bash
git clone https://github.com/peter-stuhlmann/multi-model-chat.git
cd multi-model-chat
npm install
```

## Development

```bash
npm run dev
```

Opens the app in development mode with hot module replacement.

## Build

```bash
npm run build
```

Creates the production build and packages it with electron-builder. Target formats:

| Platform | Format |
|----------|--------|
| Windows  | NSIS installer (.exe) |
| Linux    | AppImage, .deb |

## Tests

```bash
npm run test          # Run all tests once
npm run test:watch    # Watch mode
npm run test:e2e      # End-to-end tests (Playwright)
npm run typecheck     # TypeScript type checking
```

## Configuration

After launching, open settings and add at least one API key:

| Provider  | Key Format | Source |
|-----------|-----------|--------|
| OpenAI    | `sk-...`  | [platform.openai.com](https://platform.openai.com/api-keys) |
| Anthropic | `sk-ant-...` | [console.anthropic.com](https://console.anthropic.com/) |
| Google    | `AIza...` | [aistudio.google.com](https://aistudio.google.com/apikey) |
| Groq      | `gsk_...` | [console.groq.com](https://console.groq.com/keys) |
| Ollama    | — | [ollama.com](https://ollama.com/) (local, no key required) |

Keys are stored using the OS-native encryption and are never written to disk in plaintext.

## Project Structure

```
├── electron/            # Main process
│   ├── providers/       # AI provider implementations
│   ├── services/        # TTS, image generation, document parser
│   ├── ipc/             # IPC handlers and channels
│   ├── security/        # Authentication
│   └── database/        # SQLite schema (Drizzle ORM)
├── src/                 # Renderer process (React)
│   ├── components/      # UI components
│   ├── stores/          # Zustand state management
│   ├── hooks/           # Custom React hooks
│   ├── i18n/            # Translations (11 languages)
│   └── utils/           # Utility functions
├── splash/              # Splash screen
└── resources/           # App icon
```

## Tech Stack

| Area | Technology |
|------|------------|
| Framework | Electron 33 |
| Frontend | React 18, TypeScript 5 |
| Bundler | Vite 6 |
| State | Zustand |
| Styling | styled-components |
| Database | SQLite (better-sqlite3) + Drizzle ORM |
| Tests | Vitest + Playwright |
| 3D | Three.js + GSAP |

## License

MIT Peter R. Stuhlmann — see [LICENSE](LICENSE).
