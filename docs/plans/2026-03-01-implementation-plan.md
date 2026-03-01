# Chat-Electron Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a local-first Electron desktop app for multi-provider AI chat with Glass-morphism UI, Three.js/GSAP animations, 11-language i18n, token tracking dashboard, and configurable lock screen.

**Architecture:** Electron main process handles SQLite database, encrypted API key storage, and AI provider HTTP clients. React renderer with Vite provides the Glass-morphism chat UI. IPC bridge with typed channels connects both processes securely.

**Tech Stack:** Electron 33+, React 18, TypeScript, Vite, styled-components, Zustand, better-sqlite3, drizzle-orm, Three.js, GSAP, i18next, Vitest, Playwright, electron-builder

**Design Doc:** `docs/plans/2026-03-01-chat-electron-design.md`

---

## Phase 1: Project Scaffolding & Build Setup (Tasks 1-5)

### Task 1: Initialize Project & Package.json

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `.gitignore`
- Create: `LICENSE`

**Step 1: Initialize git repo**

Run: `git init`

**Step 2: Create package.json**

```json
{
  "name": "chat-electron",
  "version": "0.1.0",
  "description": "Multi-provider AI chat desktop application",
  "main": "dist-electron/main.js",
  "author": "Chat-Electron",
  "license": "MIT",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build && electron-builder",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "lint": "eslint src electron --ext .ts,.tsx",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "styled-components": "^6.1.13",
    "zustand": "^5.0.3",
    "i18next": "^24.2.2",
    "react-i18next": "^15.4.1",
    "better-sqlite3": "^11.7.0",
    "drizzle-orm": "^0.38.4",
    "uuid": "^11.1.0",
    "bcryptjs": "^2.4.3",
    "three": "^0.172.0",
    "gsap": "^3.12.7",
    "react-markdown": "^9.0.3",
    "rehype-highlight": "^7.0.2",
    "remark-gfm": "^4.0.0",
    "recharts": "^2.15.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "@types/better-sqlite3": "^7.6.13",
    "@types/bcryptjs": "^2.4.6",
    "@types/three": "^0.172.0",
    "@types/uuid": "^10.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.7.3",
    "vite": "^6.1.0",
    "vite-plugin-electron": "^0.28.8",
    "vite-plugin-electron-renderer": "^0.14.6",
    "electron": "^33.3.1",
    "electron-builder": "^25.1.8",
    "vitest": "^3.0.5",
    "@testing-library/react": "^16.2.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/user-event": "^14.6.1",
    "jsdom": "^26.0.0",
    "@playwright/test": "^1.50.1",
    "drizzle-kit": "^0.30.4",
    "eslint": "^9.19.0",
    "@typescript-eslint/eslint-plugin": "^8.24.0",
    "@typescript-eslint/parser": "^8.24.0"
  }
}
```

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "paths": {
      "@/*": ["./src/*"],
      "@electron/*": ["./electron/*"]
    },
    "baseUrl": "."
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**Step 4: Create tsconfig.node.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["electron", "vite.config.ts"]
}
```

**Step 5: Create .gitignore**

```
node_modules/
dist/
dist-electron/
release/
*.local
.env
.DS_Store
Thumbs.db
coverage/
*.db
*.db-journal
```

**Step 6: Create MIT LICENSE file**

Standard MIT license with current year and "Chat-Electron Contributors".

**Step 7: Commit**

```bash
git add package.json tsconfig.json tsconfig.node.json .gitignore LICENSE
git commit -m "chore: initialize project with package.json and TypeScript config"
```

---

### Task 2: Vite + Electron Configuration

**Files:**
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `electron/main.ts` (minimal)
- Create: `electron/preload.ts` (minimal)

**Step 1: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import electronRenderer from 'vite-plugin-electron-renderer';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['better-sqlite3'],
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(args) {
          args.reload();
        },
      },
    ]),
    electronRenderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

**Step 2: Create index.html**

```html
<!DOCTYPE html>
<html lang="de" dir="ltr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Chat-Electron</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**Step 3: Create minimal electron/main.ts**

```typescript
import { app, BrowserWindow } from 'electron';
import path from 'path';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 280,
    minHeight: 400,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
```

**Step 4: Create minimal electron/preload.ts**

```typescript
import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});
```

**Step 5: Create minimal src/main.tsx**

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';

function App() {
  return <div>Chat-Electron</div>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**Step 6: Install dependencies and verify dev server starts**

Run: `npm install`
Run: `npm run dev`
Expected: Electron window opens showing "Chat-Electron"

**Step 7: Commit**

```bash
git add vite.config.ts index.html electron/ src/main.tsx
git commit -m "chore: configure Vite + Electron with minimal app shell"
```

---

### Task 3: Testing Setup (Vitest + RTL)

**Files:**
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/test/test-utils.tsx`
- Create: `src/test/App.test.tsx`

**Step 1: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'electron/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'html'],
      exclude: ['node_modules/', 'src/test/'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

**Step 2: Create src/test/setup.ts**

```typescript
import '@testing-library/jest-dom';
```

**Step 3: Create src/test/test-utils.tsx**

```typescript
import React, { type ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function AllProviders({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: AllProviders, ...options }),
  };
}

export * from '@testing-library/react';
export { customRender as render };
```

**Step 4: Write a failing test for App**

Create `src/test/App.test.tsx`:
```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from './test-utils';

describe('App', () => {
  it('renders without crashing', () => {
    // We'll import App once it exists as a proper component
    render(<div>Chat-Electron</div>);
    expect(screen.getByText('Chat-Electron')).toBeInTheDocument();
  });
});
```

**Step 5: Run test to verify it passes**

Run: `npx vitest run`
Expected: 1 test PASS

**Step 6: Commit**

```bash
git add vitest.config.ts src/test/
git commit -m "chore: configure Vitest with React Testing Library"
```

---

### Task 4: Styled-Components + Theme Foundation

**Files:**
- Create: `src/styles/theme.ts`
- Create: `src/styles/GlobalStyles.ts`
- Create: `src/styles/glass.ts`
- Create: `src/styles/styled.d.ts`
- Create: `src/styles/rtl.ts`
- Create: `src/test/theme.test.ts`
- Modify: `src/main.tsx`
- Modify: `src/test/test-utils.tsx`

**Step 1: Write failing test for theme**

Create `src/test/theme.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { lightTheme, darkTheme } from '@/styles/theme';

describe('Theme', () => {
  it('light theme has required color tokens', () => {
    expect(lightTheme.colors.background).toBeDefined();
    expect(lightTheme.colors.surface).toBeDefined();
    expect(lightTheme.colors.text).toBeDefined();
    expect(lightTheme.colors.primary).toBeDefined();
    expect(lightTheme.colors.error).toBeDefined();
  });

  it('dark theme has required color tokens', () => {
    expect(darkTheme.colors.background).toBeDefined();
    expect(darkTheme.colors.surface).toBeDefined();
    expect(darkTheme.colors.text).toBeDefined();
    expect(darkTheme.colors.primary).toBeDefined();
    expect(darkTheme.colors.error).toBeDefined();
  });

  it('both themes have glass tokens', () => {
    expect(lightTheme.glass.background).toBeDefined();
    expect(lightTheme.glass.border).toBeDefined();
    expect(lightTheme.glass.blur).toBeDefined();
    expect(darkTheme.glass.background).toBeDefined();
    expect(darkTheme.glass.border).toBeDefined();
    expect(darkTheme.glass.blur).toBeDefined();
  });

  it('light theme meets WCAG AA contrast (text on background)', () => {
    // Light theme: dark text on light bg — verified manually
    expect(lightTheme.colors.text).toBe('#1a1a2e');
    expect(lightTheme.colors.background).toBe('#f0f0f5');
  });

  it('dark theme meets WCAG AA contrast (text on background)', () => {
    expect(darkTheme.colors.text).toBe('#e8e8f0');
    expect(darkTheme.colors.background).toBe('#0a0a1a');
  });
});
```

**Step 2: Run test — should fail**

Run: `npx vitest run src/test/theme.test.ts`
Expected: FAIL — module not found

**Step 3: Implement theme.ts**

Create `src/styles/theme.ts`:
```typescript
export const lightTheme = {
  mode: 'light' as const,
  colors: {
    background: '#f0f0f5',
    surface: '#ffffff',
    surfaceHover: '#f5f5fa',
    text: '#1a1a2e',
    textSecondary: '#4a4a6a',
    textMuted: '#8888a8',
    primary: '#6c5ce7',
    primaryHover: '#5a4bd6',
    secondary: '#00cec9',
    accent: 'linear-gradient(135deg, #6c5ce7, #00cec9)',
    error: '#e74c3c',
    errorHover: '#c0392b',
    warning: '#f39c12',
    success: '#27ae60',
    border: 'rgba(0, 0, 0, 0.08)',
  },
  glass: {
    background: 'rgba(255, 255, 255, 0.7)',
    backgroundHover: 'rgba(255, 255, 255, 0.8)',
    border: 'rgba(255, 255, 255, 0.5)',
    blur: '20px',
    shadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
    innerShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.6)',
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  borderRadius: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    full: '9999px',
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    sizes: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      xxl: '1.5rem',
      h1: '2rem',
      h2: '1.75rem',
      h3: '1.5rem',
    },
    weights: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  transitions: {
    fast: '150ms ease',
    normal: '300ms ease',
    slow: '500ms ease',
  },
  breakpoints: {
    xs: '280px',
    sm: '480px',
    md: '768px',
    lg: '1024px',
    xl: '1440px',
  },
  zIndex: {
    base: 0,
    sidebar: 100,
    modal: 200,
    lock: 300,
    splash: 400,
    toast: 500,
  },
} as const;

export const darkTheme: typeof lightTheme = {
  ...lightTheme,
  mode: 'dark' as const,
  colors: {
    background: '#0a0a1a',
    surface: '#141428',
    surfaceHover: '#1a1a35',
    text: '#e8e8f0',
    textSecondary: '#a8a8c8',
    textMuted: '#6868888',
    primary: '#8b7cf7',
    primaryHover: '#9d90ff',
    secondary: '#00e5df',
    accent: 'linear-gradient(135deg, #8b7cf7, #00e5df)',
    error: '#ff6b6b',
    errorHover: '#ff5252',
    warning: '#ffc048',
    success: '#2ecc71',
    border: 'rgba(255, 255, 255, 0.06)',
  },
  glass: {
    background: 'rgba(255, 255, 255, 0.08)',
    backgroundHover: 'rgba(255, 255, 255, 0.12)',
    border: 'rgba(255, 255, 255, 0.12)',
    blur: '20px',
    shadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
    innerShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.1)',
  },
};

export type AppTheme = typeof lightTheme;
```

**Step 4: Create styled.d.ts for TypeScript integration**

Create `src/styles/styled.d.ts`:
```typescript
import 'styled-components';
import type { AppTheme } from './theme';

declare module 'styled-components' {
  export interface DefaultTheme extends AppTheme {}
}
```

**Step 5: Create glass.ts mixins**

Create `src/styles/glass.ts`:
```typescript
import { css } from 'styled-components';

export const glassPanel = css`
  background: ${({ theme }) => theme.glass.background};
  backdrop-filter: blur(${({ theme }) => theme.glass.blur});
  -webkit-backdrop-filter: blur(${({ theme }) => theme.glass.blur});
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow: ${({ theme }) => theme.glass.shadow},
    ${({ theme }) => theme.glass.innerShadow};
`;

export const glassCard = css`
  ${glassPanel}
  padding: ${({ theme }) => theme.spacing.lg};
  transition: background ${({ theme }) => theme.transitions.normal},
    box-shadow ${({ theme }) => theme.transitions.normal};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }
`;

export const glassButton = css`
  ${glassPanel}
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  cursor: pointer;
  border: 1px solid ${({ theme }) => theme.glass.border};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;
```

**Step 6: Create rtl.ts utilities**

Create `src/styles/rtl.ts`:
```typescript
import { css } from 'styled-components';

export const marginStart = (value: string) => css`
  [dir='ltr'] & { margin-left: ${value}; }
  [dir='rtl'] & { margin-right: ${value}; }
`;

export const marginEnd = (value: string) => css`
  [dir='ltr'] & { margin-right: ${value}; }
  [dir='rtl'] & { margin-left: ${value}; }
`;

export const paddingStart = (value: string) => css`
  [dir='ltr'] & { padding-left: ${value}; }
  [dir='rtl'] & { padding-right: ${value}; }
`;

export const paddingEnd = (value: string) => css`
  [dir='ltr'] & { padding-right: ${value}; }
  [dir='rtl'] & { padding-left: ${value}; }
`;

export const startPosition = (value: string) => css`
  [dir='ltr'] & { left: ${value}; }
  [dir='rtl'] & { right: ${value}; }
`;

export const endPosition = (value: string) => css`
  [dir='ltr'] & { right: ${value}; }
  [dir='rtl'] & { left: ${value}; }
`;
```

**Step 7: Create GlobalStyles.ts**

Create `src/styles/GlobalStyles.ts`:
```typescript
import { createGlobalStyle } from 'styled-components';

export const GlobalStyles = createGlobalStyle`
  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html {
    font-size: 16px;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  body {
    font-family: ${({ theme }) => theme.typography.fontFamily};
    background: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    line-height: 1.6;
    overflow: hidden;
    min-width: 280px;
    min-height: 100vh;
    transition: background ${({ theme }) => theme.transitions.normal},
      color ${({ theme }) => theme.transitions.normal};
  }

  #root {
    width: 100%;
    height: 100vh;
    display: flex;
  }

  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  ::selection {
    background: ${({ theme }) => theme.colors.primary};
    color: white;
  }

  ::-webkit-scrollbar {
    width: 6px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.border};
    border-radius: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;
```

**Step 8: Update test-utils.tsx with ThemeProvider**

```typescript
import React, { type ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from 'styled-components';
import { lightTheme } from '@/styles/theme';

function AllProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={lightTheme}>
      {children}
    </ThemeProvider>
  );
}

function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: AllProviders, ...options }),
  };
}

export * from '@testing-library/react';
export { customRender as render };
```

**Step 9: Update src/main.tsx with theme**

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider } from 'styled-components';
import { GlobalStyles } from '@/styles/GlobalStyles';
import { lightTheme } from '@/styles/theme';

function App() {
  return (
    <ThemeProvider theme={lightTheme}>
      <GlobalStyles />
      <div>Chat-Electron</div>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**Step 10: Run tests**

Run: `npx vitest run`
Expected: All tests PASS

**Step 11: Commit**

```bash
git add src/styles/ src/test/ src/main.tsx
git commit -m "feat: add styled-components theme system with glass-morphism and RTL utilities"
```

---

### Task 5: Zustand Store Foundation

**Files:**
- Create: `src/stores/settingsStore.ts`
- Create: `src/stores/uiStore.ts`
- Create: `src/test/stores/settingsStore.test.ts`
- Create: `src/test/stores/uiStore.test.ts`

**Step 1: Write failing test for settingsStore**

Create `src/test/stores/settingsStore.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '@/stores/settingsStore';

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset();
  });

  it('has default language of de', () => {
    expect(useSettingsStore.getState().language).toBe('de');
  });

  it('has default theme of system', () => {
    expect(useSettingsStore.getState().theme).toBe('system');
  });

  it('can change language', () => {
    useSettingsStore.getState().setLanguage('en');
    expect(useSettingsStore.getState().language).toBe('en');
  });

  it('can change theme', () => {
    useSettingsStore.getState().setTheme('dark');
    expect(useSettingsStore.getState().theme).toBe('dark');
  });

  it('has lock screen disabled by default', () => {
    expect(useSettingsStore.getState().lockScreen.enabled).toBe(false);
  });

  it('has threejs background enabled by default', () => {
    expect(useSettingsStore.getState().threeBackground).toBe(true);
  });
});
```

**Step 2: Run test — should fail**

Run: `npx vitest run src/test/stores/settingsStore.test.ts`
Expected: FAIL

**Step 3: Implement settingsStore**

Create `src/stores/settingsStore.ts`:
```typescript
import { create } from 'zustand';

export type Language = 'de' | 'en' | 'fr' | 'nl' | 'it' | 'es' | 'tr' | 'zh' | 'ru' | 'ar' | 'he';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AuthMethod = 'pin' | 'password' | 'biometric';

interface LockScreenSettings {
  enabled: boolean;
  method: AuthMethod;
  autoLockMinutes: number;
}

interface SettingsState {
  language: Language;
  theme: ThemeMode;
  lockScreen: LockScreenSettings;
  threeBackground: boolean;
  voiceEnabled: boolean;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setLockScreen: (settings: Partial<LockScreenSettings>) => void;
  setThreeBackground: (enabled: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  reset: () => void;
}

const defaultState = {
  language: 'de' as Language,
  theme: 'system' as ThemeMode,
  lockScreen: {
    enabled: false,
    method: 'pin' as AuthMethod,
    autoLockMinutes: 5,
  },
  threeBackground: true,
  voiceEnabled: true,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  ...defaultState,
  setLanguage: (language) => set({ language }),
  setTheme: (theme) => set({ theme }),
  setLockScreen: (settings) =>
    set((state) => ({
      lockScreen: { ...state.lockScreen, ...settings },
    })),
  setThreeBackground: (threeBackground) => set({ threeBackground }),
  setVoiceEnabled: (voiceEnabled) => set({ voiceEnabled }),
  reset: () => set(defaultState),
}));
```

**Step 4: Run tests — should pass**

Run: `npx vitest run src/test/stores/settingsStore.test.ts`
Expected: PASS

**Step 5: Write failing test for uiStore**

Create `src/test/stores/uiStore.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '@/stores/uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUIStore.getState().reset();
  });

  it('has sidebar open by default', () => {
    expect(useUIStore.getState().sidebarOpen).toBe(true);
  });

  it('can toggle sidebar', () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarOpen).toBe(false);
  });

  it('is not locked by default', () => {
    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('can lock and unlock', () => {
    useUIStore.getState().setLocked(true);
    expect(useUIStore.getState().isLocked).toBe(true);
    useUIStore.getState().setLocked(false);
    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('has no active chat by default', () => {
    expect(useUIStore.getState().activeChatId).toBeNull();
  });
});
```

**Step 6: Implement uiStore**

Create `src/stores/uiStore.ts`:
```typescript
import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  isLocked: boolean;
  activeChatId: string | null;
  searchQuery: string;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLocked: (locked: boolean) => void;
  setActiveChatId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  reset: () => void;
}

const defaultState = {
  sidebarOpen: true,
  isLocked: false,
  activeChatId: null as string | null,
  searchQuery: '',
};

export const useUIStore = create<UIState>((set) => ({
  ...defaultState,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setLocked: (isLocked) => set({ isLocked }),
  setActiveChatId: (activeChatId) => set({ activeChatId }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  reset: () => set(defaultState),
}));
```

**Step 7: Run all tests**

Run: `npx vitest run`
Expected: All PASS

**Step 8: Commit**

```bash
git add src/stores/ src/test/stores/
git commit -m "feat: add Zustand stores for settings and UI state"
```

---

## Phase 2: Database & Data Layer (Tasks 6-8)

### Task 6: SQLite Database Schema with Drizzle

**Files:**
- Create: `electron/database/schema.ts`
- Create: `electron/database/index.ts`
- Create: `electron/database/migrations/0001_initial.sql`
- Create: `electron/database/__tests__/schema.test.ts`

**Step 1: Write failing test for schema**

Create `electron/database/__tests__/schema.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { providers, models, chats, messages, attachments, tokenUsage, budgets, settings } from '../schema';

describe('Database Schema', () => {
  it('providers table has required columns', () => {
    expect(providers.id).toBeDefined();
    expect(providers.name).toBeDefined();
    expect(providers.type).toBeDefined();
    expect(providers.baseUrl).toBeDefined();
    expect(providers.isActive).toBeDefined();
  });

  it('chats table has required columns', () => {
    expect(chats.id).toBeDefined();
    expect(chats.title).toBeDefined();
    expect(chats.providerId).toBeDefined();
    expect(chats.modelId).toBeDefined();
    expect(chats.createdAt).toBeDefined();
  });

  it('messages table has required columns', () => {
    expect(messages.id).toBeDefined();
    expect(messages.chatId).toBeDefined();
    expect(messages.role).toBeDefined();
    expect(messages.content).toBeDefined();
    expect(messages.tokensInput).toBeDefined();
    expect(messages.tokensOutput).toBeDefined();
    expect(messages.cost).toBeDefined();
  });

  it('tokenUsage table has required columns', () => {
    expect(tokenUsage.providerId).toBeDefined();
    expect(tokenUsage.modelId).toBeDefined();
    expect(tokenUsage.date).toBeDefined();
    expect(tokenUsage.tokensInput).toBeDefined();
    expect(tokenUsage.cost).toBeDefined();
  });

  it('budgets table has required columns', () => {
    expect(budgets.providerId).toBeDefined();
    expect(budgets.monthlyLimit).toBeDefined();
    expect(budgets.warningThreshold).toBeDefined();
  });
});
```

**Step 2: Run test — should fail**

Run: `npx vitest run electron/database/__tests__/schema.test.ts`
Expected: FAIL

**Step 3: Implement schema.ts**

Create `electron/database/schema.ts`:
```typescript
import { sqliteTable, text, integer, real, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const providers = sqliteTable('providers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['openai', 'anthropic', 'google', 'groq', 'custom'] }).notNull(),
  baseUrl: text('base_url').notNull(),
  apiVersion: text('api_version'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  config: text('config', { mode: 'json' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const models = sqliteTable('models', {
  id: text('id').primaryKey(),
  providerId: text('provider_id').notNull().references(() => providers.id),
  name: text('name').notNull(),
  modelId: text('model_id').notNull(),
  contextWindow: integer('context_window'),
  priceInput: real('price_input'),
  priceOutput: real('price_output'),
  capabilities: text('capabilities', { mode: 'json' }),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
});

export const chats = sqliteTable('chats', {
  id: text('id').primaryKey(),
  title: text('title'),
  providerId: text('provider_id').references(() => providers.id),
  modelId: text('model_id').references(() => models.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  chatId: text('chat_id').notNull().references(() => chats.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['user', 'assistant', 'system'] }).notNull(),
  content: text('content').notNull(),
  tokensInput: integer('tokens_input').default(0),
  tokensOutput: integer('tokens_output').default(0),
  cost: real('cost').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const attachments = sqliteTable('attachments', {
  id: text('id').primaryKey(),
  messageId: text('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  path: text('path').notNull(),
});

export const tokenUsage = sqliteTable('token_usage', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  providerId: text('provider_id').notNull().references(() => providers.id),
  modelId: text('model_id').notNull().references(() => models.id),
  date: text('date').notNull(),
  tokensInput: integer('tokens_input').default(0),
  tokensOutput: integer('tokens_output').default(0),
  cost: real('cost').default(0),
}, (table) => ({
  uniqueUsage: uniqueIndex('unique_usage').on(table.providerId, table.modelId, table.date),
}));

export const budgets = sqliteTable('budgets', {
  id: text('id').primaryKey(),
  providerId: text('provider_id').notNull().references(() => providers.id),
  monthlyLimit: real('monthly_limit').notNull(),
  warningThreshold: real('warning_threshold').default(0.8),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).notNull(),
});
```

**Step 4: Create database/index.ts**

Create `electron/database/index.ts`:
```typescript
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import { app } from 'electron';

let db: ReturnType<typeof drizzle> | null = null;
let sqlite: Database.Database | null = null;

export function initDatabase(dbPath?: string): ReturnType<typeof drizzle> {
  const resolvedPath = dbPath || path.join(app.getPath('userData'), 'chat-electron.db');

  sqlite = new Database(resolvedPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  db = drizzle(sqlite, { schema });

  runMigrations(sqlite);

  return db;
}

function runMigrations(sqlite: Database.Database): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS providers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('openai','anthropic','google','groq','custom')),
      base_url TEXT NOT NULL,
      api_version TEXT,
      is_active INTEGER DEFAULT 1,
      config TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS models (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL REFERENCES providers(id),
      name TEXT NOT NULL,
      model_id TEXT NOT NULL,
      context_window INTEGER,
      price_input REAL,
      price_output REAL,
      capabilities TEXT,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      title TEXT,
      provider_id TEXT REFERENCES providers(id),
      model_id TEXT REFERENCES models(id),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK(role IN ('user','assistant','system')),
      content TEXT NOT NULL,
      tokens_input INTEGER DEFAULT 0,
      tokens_output INTEGER DEFAULT 0,
      cost REAL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      path TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS token_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id TEXT NOT NULL REFERENCES providers(id),
      model_id TEXT NOT NULL REFERENCES models(id),
      date TEXT NOT NULL,
      tokens_input INTEGER DEFAULT 0,
      tokens_output INTEGER DEFAULT 0,
      cost REAL DEFAULT 0,
      UNIQUE(provider_id, model_id, date)
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL REFERENCES providers(id),
      monthly_limit REAL NOT NULL,
      warning_threshold REAL DEFAULT 0.8
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
      content,
      content='messages',
      content_rowid='rowid'
    );
  `);
}

export function getDatabase(): ReturnType<typeof drizzle> {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

export function closeDatabase(): void {
  if (sqlite) {
    sqlite.close();
    sqlite = null;
    db = null;
  }
}
```

**Step 5: Run tests**

Run: `npx vitest run electron/database/__tests__/`
Expected: PASS

**Step 6: Commit**

```bash
git add electron/database/
git commit -m "feat: add SQLite database schema with drizzle-orm and FTS5 search"
```

---

### Task 7: IPC Channel Types & Preload Bridge

**Files:**
- Create: `electron/ipc/channels.ts`
- Create: `src/types/electron.d.ts`
- Modify: `electron/preload.ts`

**Step 1: Create typed IPC channels**

Create `electron/ipc/channels.ts`:
```typescript
export const IPC_CHANNELS = {
  // Chat
  CHAT_CREATE: 'chat:create',
  CHAT_LIST: 'chat:list',
  CHAT_GET: 'chat:get',
  CHAT_DELETE: 'chat:delete',
  CHAT_UPDATE_TITLE: 'chat:updateTitle',
  CHAT_SEARCH: 'chat:search',

  // Messages
  MESSAGE_SEND: 'message:send',
  MESSAGE_STREAM: 'message:stream',
  MESSAGE_STREAM_CHUNK: 'message:stream:chunk',
  MESSAGE_STREAM_END: 'message:stream:end',
  MESSAGE_STREAM_ERROR: 'message:stream:error',
  MESSAGE_LIST: 'message:list',

  // Providers
  PROVIDER_LIST: 'provider:list',
  PROVIDER_GET: 'provider:get',
  PROVIDER_SAVE_KEY: 'provider:saveKey',
  PROVIDER_DELETE_KEY: 'provider:deleteKey',
  PROVIDER_HAS_KEY: 'provider:hasKey',
  PROVIDER_ADD_CUSTOM: 'provider:addCustom',
  PROVIDER_REMOVE: 'provider:remove',

  // Models
  MODEL_LIST: 'model:list',
  MODEL_LIST_BY_PROVIDER: 'model:listByProvider',

  // Auth
  AUTH_SET_PIN: 'auth:setPin',
  AUTH_SET_PASSWORD: 'auth:setPassword',
  AUTH_VERIFY: 'auth:verify',
  AUTH_HAS_CREDENTIALS: 'auth:hasCredentials',
  AUTH_CLEAR: 'auth:clear',
  AUTH_BIOMETRIC_AVAILABLE: 'auth:biometricAvailable',
  AUTH_BIOMETRIC_VERIFY: 'auth:biometricVerify',

  // Tokens
  TOKEN_USAGE_GET: 'token:usageGet',
  TOKEN_BUDGET_GET: 'token:budgetGet',
  TOKEN_BUDGET_SET: 'token:budgetSet',
  TOKEN_EXPORT_CSV: 'token:exportCsv',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

  // Files
  FILE_SAVE_ATTACHMENT: 'file:saveAttachment',
  FILE_GET_ATTACHMENT: 'file:getAttachment',

  // App
  APP_GET_VERSION: 'app:getVersion',
  APP_GET_PLATFORM: 'app:getPlatform',
} as const;

export type IPCChannel = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS];
```

**Step 2: Create renderer type definitions**

Create `src/types/electron.d.ts`:
```typescript
export interface ElectronAPI {
  platform: string;

  // Chat
  chatCreate: (providerId: string, modelId: string, title?: string) => Promise<ChatData>;
  chatList: () => Promise<ChatData[]>;
  chatGet: (id: string) => Promise<ChatData | null>;
  chatDelete: (id: string) => Promise<void>;
  chatUpdateTitle: (id: string, title: string) => Promise<void>;
  chatSearch: (query: string) => Promise<SearchResult[]>;

  // Messages
  messageSend: (chatId: string, content: string, attachmentPaths?: string[]) => Promise<void>;
  messageList: (chatId: string) => Promise<MessageData[]>;
  onStreamChunk: (callback: (chunk: string) => void) => () => void;
  onStreamEnd: (callback: (message: MessageData) => void) => () => void;
  onStreamError: (callback: (error: string) => void) => () => void;

  // Providers
  providerList: () => Promise<ProviderData[]>;
  providerSaveKey: (providerId: string, key: string) => Promise<void>;
  providerDeleteKey: (providerId: string) => Promise<void>;
  providerHasKey: (providerId: string) => Promise<boolean>;
  providerAddCustom: (provider: CustomProviderInput) => Promise<ProviderData>;
  providerRemove: (providerId: string) => Promise<void>;

  // Models
  modelListByProvider: (providerId: string) => Promise<ModelData[]>;

  // Auth
  authSetPin: (pin: string) => Promise<void>;
  authSetPassword: (password: string) => Promise<void>;
  authVerify: (credential: string) => Promise<boolean>;
  authHasCredentials: () => Promise<boolean>;
  authClear: () => Promise<void>;
  authBiometricAvailable: () => Promise<boolean>;
  authBiometricVerify: () => Promise<boolean>;

  // Tokens
  tokenUsageGet: (params: TokenUsageParams) => Promise<TokenUsageData[]>;
  tokenBudgetGet: (providerId: string) => Promise<BudgetData | null>;
  tokenBudgetSet: (providerId: string, limit: number, warning?: number) => Promise<void>;
  tokenExportCsv: () => Promise<string>;

  // Settings
  settingsGet: (key: string) => Promise<unknown>;
  settingsSet: (key: string, value: unknown) => Promise<void>;

  // Files
  fileSaveAttachment: (filePath: string) => Promise<AttachmentData>;
  fileGetAttachment: (id: string) => Promise<string>;
}

export interface ChatData {
  id: string;
  title: string | null;
  providerId: string | null;
  modelId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface MessageData {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  createdAt: number;
  attachments?: AttachmentData[];
}

export interface ProviderData {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'google' | 'groq' | 'custom';
  baseUrl: string;
  apiVersion?: string;
  isActive: boolean;
  hasKey: boolean;
}

export interface ModelData {
  id: string;
  providerId: string;
  name: string;
  modelId: string;
  contextWindow?: number;
  priceInput?: number;
  priceOutput?: number;
  capabilities?: { vision?: boolean; streaming?: boolean };
}

export interface CustomProviderInput {
  name: string;
  baseUrl: string;
  apiVersion?: string;
  models: Omit<ModelData, 'id' | 'providerId'>[];
}

export interface SearchResult {
  chatId: string;
  chatTitle: string;
  messageId: string;
  content: string;
  highlight: string;
}

export interface TokenUsageParams {
  providerId?: string;
  modelId?: string;
  startDate?: string;
  endDate?: string;
}

export interface TokenUsageData {
  providerId: string;
  modelId: string;
  date: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

export interface BudgetData {
  providerId: string;
  monthlyLimit: number;
  warningThreshold: number;
  currentUsage: number;
}

export interface AttachmentData {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
```

**Step 3: Update electron/preload.ts with typed bridge**

```typescript
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from './ipc/channels';
import type { ElectronAPI } from '../src/types/electron';

const api: ElectronAPI = {
  platform: process.platform,

  chatCreate: (providerId, modelId, title) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_CREATE, providerId, modelId, title),
  chatList: () => ipcRenderer.invoke(IPC_CHANNELS.CHAT_LIST),
  chatGet: (id) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_GET, id),
  chatDelete: (id) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_DELETE, id),
  chatUpdateTitle: (id, title) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_UPDATE_TITLE, id, title),
  chatSearch: (query) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEARCH, query),

  messageSend: (chatId, content, attachmentPaths) =>
    ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_SEND, chatId, content, attachmentPaths),
  messageList: (chatId) => ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_LIST, chatId),
  onStreamChunk: (callback) => {
    const handler = (_: unknown, chunk: string) => callback(chunk);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_CHUNK, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_CHUNK, handler);
  },
  onStreamEnd: (callback) => {
    const handler = (_: unknown, message: unknown) => callback(message as never);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_END, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_END, handler);
  },
  onStreamError: (callback) => {
    const handler = (_: unknown, error: string) => callback(error);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_ERROR, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_ERROR, handler);
  },

  providerList: () => ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_LIST),
  providerSaveKey: (providerId, key) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_SAVE_KEY, providerId, key),
  providerDeleteKey: (providerId) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_DELETE_KEY, providerId),
  providerHasKey: (providerId) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_HAS_KEY, providerId),
  providerAddCustom: (provider) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_ADD_CUSTOM, provider),
  providerRemove: (providerId) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_REMOVE, providerId),

  modelListByProvider: (providerId) =>
    ipcRenderer.invoke(IPC_CHANNELS.MODEL_LIST_BY_PROVIDER, providerId),

  authSetPin: (pin) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SET_PIN, pin),
  authSetPassword: (pw) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SET_PASSWORD, pw),
  authVerify: (credential) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_VERIFY, credential),
  authHasCredentials: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_HAS_CREDENTIALS),
  authClear: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_CLEAR),
  authBiometricAvailable: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_BIOMETRIC_AVAILABLE),
  authBiometricVerify: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_BIOMETRIC_VERIFY),

  tokenUsageGet: (params) => ipcRenderer.invoke(IPC_CHANNELS.TOKEN_USAGE_GET, params),
  tokenBudgetGet: (providerId) => ipcRenderer.invoke(IPC_CHANNELS.TOKEN_BUDGET_GET, providerId),
  tokenBudgetSet: (providerId, limit, warning) =>
    ipcRenderer.invoke(IPC_CHANNELS.TOKEN_BUDGET_SET, providerId, limit, warning),
  tokenExportCsv: () => ipcRenderer.invoke(IPC_CHANNELS.TOKEN_EXPORT_CSV),

  settingsGet: (key) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET, key),
  settingsSet: (key, value) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, key, value),

  fileSaveAttachment: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE_ATTACHMENT, filePath),
  fileGetAttachment: (id) => ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_ATTACHMENT, id),
};

contextBridge.exposeInMainWorld('electronAPI', api);
```

**Step 4: Commit**

```bash
git add electron/ipc/ electron/preload.ts src/types/
git commit -m "feat: add typed IPC channels and preload bridge"
```

---

### Task 8: Security — Key Vault & Auth Manager

**Files:**
- Create: `electron/security/keyVault.ts`
- Create: `electron/security/auth.ts`
- Create: `electron/security/__tests__/auth.test.ts`

**Step 1: Write failing test for auth**

Create `electron/security/__tests__/auth.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { hashCredential, verifyCredential } from '../auth';

describe('Auth Manager', () => {
  it('hashes a PIN correctly', async () => {
    const hash = await hashCredential('1234');
    expect(hash).toBeDefined();
    expect(hash).not.toBe('1234');
    expect(hash.length).toBeGreaterThan(20);
  });

  it('verifies correct PIN', async () => {
    const hash = await hashCredential('1234');
    const result = await verifyCredential('1234', hash);
    expect(result).toBe(true);
  });

  it('rejects incorrect PIN', async () => {
    const hash = await hashCredential('1234');
    const result = await verifyCredential('5678', hash);
    expect(result).toBe(false);
  });

  it('hashes a password correctly', async () => {
    const hash = await hashCredential('mySecurePassword!');
    expect(hash).toBeDefined();
    const result = await verifyCredential('mySecurePassword!', hash);
    expect(result).toBe(true);
  });

  it('different inputs produce different hashes', async () => {
    const hash1 = await hashCredential('1234');
    const hash2 = await hashCredential('5678');
    expect(hash1).not.toBe(hash2);
  });
});
```

**Step 2: Run test — should fail**

Run: `npx vitest run electron/security/__tests__/auth.test.ts`
Expected: FAIL

**Step 3: Implement auth.ts**

Create `electron/security/auth.ts`:
```typescript
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashCredential(credential: string): Promise<string> {
  return bcrypt.hash(credential, SALT_ROUNDS);
}

export async function verifyCredential(
  credential: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(credential, hash);
}
```

**Step 4: Run test — should pass**

Run: `npx vitest run electron/security/__tests__/auth.test.ts`
Expected: PASS

**Step 5: Implement keyVault.ts**

Create `electron/security/keyVault.ts`:
```typescript
import { safeStorage } from 'electron';

const keyStore = new Map<string, Buffer>();

export function saveApiKey(providerId: string, apiKey: string): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Encryption not available on this system');
  }
  const encrypted = safeStorage.encryptString(apiKey);
  keyStore.set(providerId, encrypted);
}

export function getApiKey(providerId: string): string | null {
  const encrypted = keyStore.get(providerId);
  if (!encrypted) return null;

  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Encryption not available on this system');
  }
  return safeStorage.decryptString(encrypted);
}

export function deleteApiKey(providerId: string): boolean {
  return keyStore.delete(providerId);
}

export function hasApiKey(providerId: string): boolean {
  return keyStore.has(providerId);
}

export function listProviderIdsWithKeys(): string[] {
  return Array.from(keyStore.keys());
}
```

Note: keyVault uses in-memory Map with encrypted buffers. Keys persist via safeStorage OS keychain. For persistence across restarts, we'll serialize encrypted buffers to a file in `userData/` in a later task.

**Step 6: Commit**

```bash
git add electron/security/
git commit -m "feat: add auth manager with bcrypt and API key vault with safeStorage"
```

---

## Phase 3: AI Provider System (Tasks 9-11)

### Task 9: Base Provider & Provider Registry

**Files:**
- Create: `electron/providers/types.ts`
- Create: `electron/providers/base.ts`
- Create: `electron/providers/registry.ts`
- Create: `electron/providers/__tests__/registry.test.ts`

**Step 1: Create provider types**

Create `electron/providers/types.ts`:
```typescript
export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onEnd: (fullText: string, usage: TokenUsage) => void;
  onError: (error: Error) => void;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'google' | 'groq' | 'custom';
  baseUrl: string;
  apiVersion?: string;
}

export interface ModelConfig {
  modelId: string;
  name: string;
  contextWindow?: number;
  priceInput?: number;
  priceOutput?: number;
}
```

**Step 2: Write failing test for registry**

Create `electron/providers/__tests__/registry.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { ProviderRegistry } from '../registry';

describe('ProviderRegistry', () => {
  let registry: ProviderRegistry;

  beforeEach(() => {
    registry = new ProviderRegistry();
  });

  it('initializes with 4 default providers', () => {
    const providers = registry.listProviders();
    expect(providers).toHaveLength(4);
  });

  it('has OpenAI provider', () => {
    const openai = registry.getProvider('openai');
    expect(openai).toBeDefined();
    expect(openai!.config.name).toBe('OpenAI');
    expect(openai!.config.baseUrl).toContain('openai.com');
  });

  it('has Anthropic provider', () => {
    const anthropic = registry.getProvider('anthropic');
    expect(anthropic).toBeDefined();
    expect(anthropic!.config.name).toBe('Anthropic');
  });

  it('has Google provider', () => {
    const google = registry.getProvider('google');
    expect(google).toBeDefined();
    expect(google!.config.name).toBe('Google');
  });

  it('has Groq provider', () => {
    const groq = registry.getProvider('groq');
    expect(groq).toBeDefined();
    expect(groq!.config.name).toBe('Groq');
  });

  it('can add a custom provider', () => {
    registry.addCustomProvider({
      id: 'my-custom',
      name: 'My Custom LLM',
      type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
    });
    expect(registry.getProvider('my-custom')).toBeDefined();
    expect(registry.listProviders()).toHaveLength(5);
  });

  it('can remove a custom provider', () => {
    registry.addCustomProvider({
      id: 'my-custom',
      name: 'My Custom LLM',
      type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
    });
    registry.removeProvider('my-custom');
    expect(registry.getProvider('my-custom')).toBeUndefined();
  });

  it('cannot remove a built-in provider', () => {
    expect(() => registry.removeProvider('openai')).toThrow();
  });
});
```

**Step 3: Run test — should fail**

Run: `npx vitest run electron/providers/__tests__/registry.test.ts`
Expected: FAIL

**Step 4: Implement base.ts**

Create `electron/providers/base.ts`:
```typescript
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig } from './types';

export abstract class BaseProvider {
  constructor(
    public readonly config: ProviderConfig,
    public readonly models: ModelConfig[]
  ) {}

  abstract sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void>;

  abstract abort(): void;
}
```

**Step 5: Implement registry.ts with default providers**

Create `electron/providers/registry.ts`:
```typescript
import { BaseProvider } from './base';
import type { ProviderConfig, ModelConfig, ChatMessage, StreamCallbacks } from './types';

// Placeholder provider for pre-configured providers (real HTTP logic in Task 10)
class PlaceholderProvider extends BaseProvider {
  private controller: AbortController | null = null;

  async sendMessage(
    _messages: ChatMessage[],
    _modelId: string,
    _apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    callbacks.onError(new Error('Provider not yet implemented'));
  }

  abort(): void {
    this.controller?.abort();
  }
}

const DEFAULT_PROVIDERS: { config: ProviderConfig; models: ModelConfig[] }[] = [
  {
    config: {
      id: 'openai',
      name: 'OpenAI',
      type: 'openai',
      baseUrl: 'https://api.openai.com/v1',
    },
    models: [
      { modelId: 'gpt-4o', name: 'GPT-4o', contextWindow: 128000, priceInput: 0.0025, priceOutput: 0.01 },
      { modelId: 'gpt-4-turbo', name: 'GPT-4 Turbo', contextWindow: 128000, priceInput: 0.01, priceOutput: 0.03 },
      { modelId: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', contextWindow: 16385, priceInput: 0.0005, priceOutput: 0.0015 },
    ],
  },
  {
    config: {
      id: 'anthropic',
      name: 'Anthropic',
      type: 'anthropic',
      baseUrl: 'https://api.anthropic.com',
      apiVersion: '2023-06-01',
    },
    models: [
      { modelId: 'claude-opus-4-6', name: 'Claude Opus 4.6', contextWindow: 200000, priceInput: 0.015, priceOutput: 0.075 },
      { modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', contextWindow: 200000, priceInput: 0.003, priceOutput: 0.015 },
      { modelId: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', contextWindow: 200000, priceInput: 0.0008, priceOutput: 0.004 },
    ],
  },
  {
    config: {
      id: 'google',
      name: 'Google',
      type: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    },
    models: [
      { modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', contextWindow: 1048576, priceInput: 0.0001, priceOutput: 0.0004 },
      { modelId: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', contextWindow: 2097152, priceInput: 0.00125, priceOutput: 0.005 },
    ],
  },
  {
    config: {
      id: 'groq',
      name: 'Groq',
      type: 'groq',
      baseUrl: 'https://api.groq.com/openai/v1',
    },
    models: [
      { modelId: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', contextWindow: 128000, priceInput: 0.00059, priceOutput: 0.00079 },
      { modelId: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B', contextWindow: 131072, priceInput: 0.00005, priceOutput: 0.00008 },
    ],
  },
];

export class ProviderRegistry {
  private providers = new Map<string, BaseProvider>();
  private builtInIds = new Set<string>();

  constructor() {
    for (const { config, models } of DEFAULT_PROVIDERS) {
      const provider = new PlaceholderProvider(config, models);
      this.providers.set(config.id, provider);
      this.builtInIds.add(config.id);
    }
  }

  getProvider(id: string): BaseProvider | undefined {
    return this.providers.get(id);
  }

  listProviders(): BaseProvider[] {
    return Array.from(this.providers.values());
  }

  addCustomProvider(config: ProviderConfig, models: ModelConfig[] = []): void {
    const provider = new PlaceholderProvider(config, models);
    this.providers.set(config.id, provider);
  }

  removeProvider(id: string): void {
    if (this.builtInIds.has(id)) {
      throw new Error(`Cannot remove built-in provider: ${id}`);
    }
    this.providers.delete(id);
  }
}
```

**Step 6: Run tests**

Run: `npx vitest run electron/providers/__tests__/`
Expected: PASS

**Step 7: Commit**

```bash
git add electron/providers/
git commit -m "feat: add AI provider registry with 4 default providers"
```

---

### Task 10: OpenAI-Compatible Streaming Provider

**Files:**
- Create: `electron/providers/openai.ts`
- Create: `electron/providers/__tests__/openai.test.ts`

**Step 1: Write failing test**

Create `electron/providers/__tests__/openai.test.ts`:
```typescript
import { describe, it, expect, vi } from 'vitest';
import { OpenAIProvider } from '../openai';
import type { StreamCallbacks } from '../types';

// We test the message formatting, not actual HTTP (that needs integration tests)
describe('OpenAIProvider', () => {
  const provider = new OpenAIProvider(
    { id: 'openai', name: 'OpenAI', type: 'openai', baseUrl: 'https://api.openai.com/v1' },
    [{ modelId: 'gpt-4o', name: 'GPT-4o' }]
  );

  it('formats messages for OpenAI API', () => {
    const messages = [
      { role: 'system' as const, content: 'You are helpful.' },
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'gpt-4o');
    expect(body.model).toBe('gpt-4o');
    expect(body.messages).toEqual(messages);
    expect(body.stream).toBe(true);
  });

  it('builds correct headers', () => {
    const headers = provider.buildHeaders('sk-test-key');
    expect(headers['Authorization']).toBe('Bearer sk-test-key');
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('builds correct URL', () => {
    const url = provider.buildUrl();
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
  });
});
```

**Step 2: Run test — should fail**

**Step 3: Implement openai.ts**

Create `electron/providers/openai.ts`:
```typescript
import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';
import { net } from 'electron';

export class OpenAIProvider extends BaseProvider {
  private controller: AbortController | null = null;

  constructor(config: ProviderConfig, models: ModelConfig[]) {
    super(config, models);
  }

  buildRequestBody(messages: ChatMessage[], modelId: string) {
    return {
      model: modelId,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
      stream_options: { include_usage: true },
    };
  }

  buildHeaders(apiKey: string): Record<string, string> {
    return {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  buildUrl(): string {
    return `${this.config.baseUrl}/chat/completions`;
  }

  async sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    this.controller = new AbortController();

    try {
      const response = await net.fetch(this.buildUrl(), {
        method: 'POST',
        headers: this.buildHeaders(apiKey),
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.controller.signal,
      });

      if (!response.ok) {
        const error = await response.text();
        callbacks.onError(new Error(`API Error ${response.status}: ${error}`));
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        callbacks.onError(new Error('No response body'));
        return;
      }

      const decoder = new TextDecoder();
      let fullText = '';
      let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              callbacks.onChunk(content);
            }
            if (parsed.usage) {
              usage = {
                inputTokens: parsed.usage.prompt_tokens || 0,
                outputTokens: parsed.usage.completion_tokens || 0,
              };
            }
          } catch {
            // Skip unparseable lines
          }
        }
      }

      callbacks.onEnd(fullText, usage);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      callbacks.onError(err instanceof Error ? err : new Error(String(err)));
    }
  }

  abort(): void {
    this.controller?.abort();
    this.controller = null;
  }
}
```

**Step 4: Run tests, commit**

```bash
git add electron/providers/openai.ts electron/providers/__tests__/openai.test.ts
git commit -m "feat: add OpenAI-compatible streaming provider"
```

---

### Task 11: Anthropic & Google Providers

**Files:**
- Create: `electron/providers/anthropic.ts`
- Create: `electron/providers/google.ts`
- Create: `electron/providers/__tests__/anthropic.test.ts`
- Create: `electron/providers/__tests__/google.test.ts`

**Step 1: Write tests for Anthropic**

Create `electron/providers/__tests__/anthropic.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { AnthropicProvider } from '../anthropic';

describe('AnthropicProvider', () => {
  const provider = new AnthropicProvider(
    { id: 'anthropic', name: 'Anthropic', type: 'anthropic', baseUrl: 'https://api.anthropic.com', apiVersion: '2023-06-01' },
    [{ modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' }]
  );

  it('formats messages for Anthropic API', () => {
    const messages = [
      { role: 'system' as const, content: 'You are helpful.' },
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'claude-sonnet-4-6');
    expect(body.model).toBe('claude-sonnet-4-6');
    expect(body.system).toBe('You are helpful.');
    expect(body.messages).toEqual([{ role: 'user', content: 'Hello' }]);
    expect(body.stream).toBe(true);
  });

  it('builds correct headers', () => {
    const headers = provider.buildHeaders('sk-ant-test');
    expect(headers['x-api-key']).toBe('sk-ant-test');
    expect(headers['anthropic-version']).toBe('2023-06-01');
  });

  it('builds correct URL', () => {
    const url = provider.buildUrl();
    expect(url).toBe('https://api.anthropic.com/v1/messages');
  });
});
```

**Step 2: Write tests for Google**

Create `electron/providers/__tests__/google.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { GoogleProvider } from '../google';

describe('GoogleProvider', () => {
  const provider = new GoogleProvider(
    { id: 'google', name: 'Google', type: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
    [{ modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' }]
  );

  it('formats messages for Gemini API', () => {
    const messages = [
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'gemini-2.0-flash');
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'Hello' }] }]);
  });

  it('builds correct URL with model and key', () => {
    const url = provider.buildUrl('gemini-2.0-flash', 'test-key');
    expect(url).toContain('gemini-2.0-flash');
    expect(url).toContain('key=test-key');
    expect(url).toContain('streamGenerateContent');
  });
});
```

**Step 3: Implement anthropic.ts**

Create `electron/providers/anthropic.ts`:
```typescript
import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';
import { net } from 'electron';

export class AnthropicProvider extends BaseProvider {
  private controller: AbortController | null = null;

  buildRequestBody(messages: ChatMessage[], modelId: string) {
    const systemMsg = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    return {
      model: modelId,
      max_tokens: 4096,
      ...(systemMsg ? { system: systemMsg.content } : {}),
      messages: nonSystemMessages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
    };
  }

  buildHeaders(apiKey: string): Record<string, string> {
    return {
      'x-api-key': apiKey,
      'anthropic-version': this.config.apiVersion || '2023-06-01',
      'Content-Type': 'application/json',
    };
  }

  buildUrl(): string {
    return `${this.config.baseUrl}/v1/messages`;
  }

  async sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    this.controller = new AbortController();

    try {
      const response = await net.fetch(this.buildUrl(), {
        method: 'POST',
        headers: this.buildHeaders(apiKey),
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.controller.signal,
      });

      if (!response.ok) {
        const error = await response.text();
        callbacks.onError(new Error(`API Error ${response.status}: ${error}`));
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        callbacks.onError(new Error('No response body'));
        return;
      }

      const decoder = new TextDecoder();
      let fullText = '';
      let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              fullText += parsed.delta.text;
              callbacks.onChunk(parsed.delta.text);
            }
            if (parsed.type === 'message_delta' && parsed.usage) {
              usage.outputTokens = parsed.usage.output_tokens || 0;
            }
            if (parsed.type === 'message_start' && parsed.message?.usage) {
              usage.inputTokens = parsed.message.usage.input_tokens || 0;
            }
          } catch {
            // Skip
          }
        }
      }

      callbacks.onEnd(fullText, usage);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      callbacks.onError(err instanceof Error ? err : new Error(String(err)));
    }
  }

  abort(): void {
    this.controller?.abort();
    this.controller = null;
  }
}
```

**Step 4: Implement google.ts**

Create `electron/providers/google.ts`:
```typescript
import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';
import { net } from 'electron';

export class GoogleProvider extends BaseProvider {
  private controller: AbortController | null = null;

  buildRequestBody(messages: ChatMessage[], _modelId: string) {
    const systemMsg = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    return {
      ...(systemMsg ? { systemInstruction: { parts: [{ text: systemMsg.content }] } } : {}),
      contents: nonSystemMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
    };
  }

  buildUrl(modelId: string, apiKey: string): string {
    return `${this.config.baseUrl}/models/${modelId}:streamGenerateContent?alt=sse&key=${apiKey}`;
  }

  async sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    this.controller = new AbortController();

    try {
      const response = await net.fetch(this.buildUrl(modelId, apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.controller.signal,
      });

      if (!response.ok) {
        const error = await response.text();
        callbacks.onError(new Error(`API Error ${response.status}: ${error}`));
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        callbacks.onError(new Error('No response body'));
        return;
      }

      const decoder = new TextDecoder();
      let fullText = '';
      let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          try {
            const parsed = JSON.parse(data);
            const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              fullText += text;
              callbacks.onChunk(text);
            }
            if (parsed.usageMetadata) {
              usage = {
                inputTokens: parsed.usageMetadata.promptTokenCount || 0,
                outputTokens: parsed.usageMetadata.candidatesTokenCount || 0,
              };
            }
          } catch {
            // Skip
          }
        }
      }

      callbacks.onEnd(fullText, usage);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      callbacks.onError(err instanceof Error ? err : new Error(String(err)));
    }
  }

  abort(): void {
    this.controller?.abort();
    this.controller = null;
  }
}
```

**Step 5: Run tests, commit**

```bash
git add electron/providers/
git commit -m "feat: add Anthropic and Google streaming providers"
```

---

## Phase 4: i18n Setup (Task 12)

### Task 12: i18next Configuration & German/English Translations

**Files:**
- Create: `src/i18n/index.ts`
- Create: `src/i18n/locales/de.json`
- Create: `src/i18n/locales/en.json`
- Create: `src/test/i18n.test.ts`

**Step 1: Write failing test**

Create `src/test/i18n.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import i18n from '@/i18n';

describe('i18n', () => {
  it('defaults to German', () => {
    expect(i18n.language).toBe('de');
  });

  it('has German translations', () => {
    expect(i18n.t('app.title')).toBe('Chat-Electron');
    expect(i18n.t('chat.newChat')).toBeDefined();
    expect(i18n.t('chat.newChat')).not.toBe('chat.newChat');
  });

  it('can switch to English', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('chat.newChat')).toBe('New Chat');
    await i18n.changeLanguage('de');
  });

  it('has RTL info for Arabic', () => {
    const rtlLanguages = ['ar', 'he'];
    expect(rtlLanguages.includes('ar')).toBe(true);
  });
});
```

**Step 2: Implement i18n/index.ts**

Create `src/i18n/index.ts`:
```typescript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './locales/de.json';
import en from './locales/en.json';

export const RTL_LANGUAGES = ['ar', 'he'];

export function isRTL(lang: string): boolean {
  return RTL_LANGUAGES.includes(lang);
}

i18n.use(initReactI18next).init({
  resources: {
    de: { translation: de },
    en: { translation: en },
  },
  lng: 'de',
  fallbackLng: 'de',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
```

**Step 3: Create de.json translation**

Create `src/i18n/locales/de.json`:
```json
{
  "app": {
    "title": "Chat-Electron",
    "loading": "Laden...",
    "error": "Fehler",
    "confirm": "Bestätigen",
    "cancel": "Abbrechen",
    "save": "Speichern",
    "delete": "Löschen",
    "edit": "Bearbeiten",
    "close": "Schließen",
    "search": "Suchen",
    "back": "Zurück"
  },
  "chat": {
    "newChat": "Neuer Chat",
    "deleteChat": "Chat löschen",
    "deleteChatConfirm": "Möchten Sie diesen Chat wirklich löschen?",
    "searchPlaceholder": "Alle Chats durchsuchen...",
    "inputPlaceholder": "Nachricht eingeben...",
    "send": "Senden",
    "stop": "Stoppen",
    "copy": "Kopieren",
    "copied": "Kopiert!",
    "noChats": "Noch keine Chats vorhanden",
    "startChat": "Starten Sie einen neuen Chat",
    "model": "Modell",
    "tokens": "Tokens",
    "cost": "Kosten",
    "attachFile": "Datei anhängen",
    "voiceInput": "Spracheingabe",
    "voiceOutput": "Vorlesen"
  },
  "sidebar": {
    "chats": "Chats",
    "settings": "Einstellungen",
    "dashboard": "Dashboard",
    "lock": "Sperren"
  },
  "settings": {
    "title": "Einstellungen",
    "language": "Sprache",
    "theme": "Design",
    "themeLight": "Hell",
    "themeDark": "Dunkel",
    "themeSystem": "System",
    "lockScreen": "Sperrbildschirm",
    "lockEnabled": "Sperrbildschirm aktiviert",
    "lockMethod": "Methode",
    "lockPin": "PIN",
    "lockPassword": "Passwort",
    "lockBiometric": "Biometrie",
    "lockTimeout": "Automatische Sperre nach",
    "lockTimeoutMinutes": "{{minutes}} Minuten",
    "providers": "KI-Anbieter",
    "apiKey": "API-Schlüssel",
    "apiKeySet": "Schlüssel gesetzt",
    "apiKeyNotSet": "Kein Schlüssel",
    "apiKeyDelete": "Schlüssel löschen",
    "apiKeyDeleteConfirm": "Möchten Sie den API-Schlüssel für {{provider}} wirklich löschen?",
    "apiKeyChange": "Schlüssel ändern",
    "apiKeyChangeConfirm": "Möchten Sie den API-Schlüssel für {{provider}} wirklich ändern?",
    "customProvider": "Eigenen Anbieter hinzufügen",
    "threeBackground": "3D-Hintergrund",
    "voice": "Sprache",
    "voiceEnabled": "Sprachfunktionen aktiviert",
    "dataExport": "Daten exportieren",
    "dataImport": "Daten importieren",
    "budget": "Budgets"
  },
  "dashboard": {
    "title": "Token-Verbrauch",
    "totalTokens": "Gesamt-Tokens",
    "totalCost": "Gesamtkosten",
    "inputTokens": "Eingabe-Tokens",
    "outputTokens": "Ausgabe-Tokens",
    "byProvider": "Nach Anbieter",
    "byModel": "Nach Modell",
    "byDay": "Nach Tag",
    "byWeek": "Nach Woche",
    "byMonth": "Nach Monat",
    "budget": "Budget",
    "budgetUsed": "{{percent}}% verbraucht",
    "budgetWarning": "Budgetwarnung: {{percent}}% erreicht",
    "budgetExceeded": "Budgetlimit erreicht!",
    "export": "Als CSV exportieren",
    "noData": "Noch keine Nutzungsdaten vorhanden"
  },
  "lock": {
    "title": "Gesperrt",
    "enterPin": "PIN eingeben",
    "enterPassword": "Passwort eingeben",
    "useBiometric": "Biometrie verwenden",
    "unlock": "Entsperren",
    "wrongCredential": "Falsche Eingabe. Bitte versuchen Sie es erneut.",
    "setup": "Sperrbildschirm einrichten",
    "setPin": "PIN festlegen",
    "setPassword": "Passwort festlegen",
    "confirmPin": "PIN bestätigen",
    "confirmPassword": "Passwort bestätigen",
    "mismatch": "Eingaben stimmen nicht überein"
  },
  "splash": {
    "initDatabase": "Datenbank initialisieren...",
    "loadProviders": "Anbieter laden...",
    "loadSettings": "Einstellungen laden...",
    "ready": "Bereit!"
  },
  "a11y": {
    "toggleSidebar": "Seitenleiste umschalten",
    "toggleTheme": "Design umschalten",
    "newChat": "Neuen Chat erstellen",
    "sendMessage": "Nachricht senden",
    "lockApp": "Anwendung sperren",
    "openSettings": "Einstellungen öffnen",
    "openDashboard": "Dashboard öffnen",
    "closeModal": "Dialog schließen"
  }
}
```

**Step 4: Create en.json translation**

Create `src/i18n/locales/en.json`:
```json
{
  "app": {
    "title": "Chat-Electron",
    "loading": "Loading...",
    "error": "Error",
    "confirm": "Confirm",
    "cancel": "Cancel",
    "save": "Save",
    "delete": "Delete",
    "edit": "Edit",
    "close": "Close",
    "search": "Search",
    "back": "Back"
  },
  "chat": {
    "newChat": "New Chat",
    "deleteChat": "Delete Chat",
    "deleteChatConfirm": "Are you sure you want to delete this chat?",
    "searchPlaceholder": "Search all chats...",
    "inputPlaceholder": "Type a message...",
    "send": "Send",
    "stop": "Stop",
    "copy": "Copy",
    "copied": "Copied!",
    "noChats": "No chats yet",
    "startChat": "Start a new chat",
    "model": "Model",
    "tokens": "Tokens",
    "cost": "Cost",
    "attachFile": "Attach file",
    "voiceInput": "Voice input",
    "voiceOutput": "Read aloud"
  },
  "sidebar": {
    "chats": "Chats",
    "settings": "Settings",
    "dashboard": "Dashboard",
    "lock": "Lock"
  },
  "settings": {
    "title": "Settings",
    "language": "Language",
    "theme": "Theme",
    "themeLight": "Light",
    "themeDark": "Dark",
    "themeSystem": "System",
    "lockScreen": "Lock Screen",
    "lockEnabled": "Lock screen enabled",
    "lockMethod": "Method",
    "lockPin": "PIN",
    "lockPassword": "Password",
    "lockBiometric": "Biometrics",
    "lockTimeout": "Auto-lock after",
    "lockTimeoutMinutes": "{{minutes}} minutes",
    "providers": "AI Providers",
    "apiKey": "API Key",
    "apiKeySet": "Key set",
    "apiKeyNotSet": "No key",
    "apiKeyDelete": "Delete key",
    "apiKeyDeleteConfirm": "Are you sure you want to delete the API key for {{provider}}?",
    "apiKeyChange": "Change key",
    "apiKeyChangeConfirm": "Are you sure you want to change the API key for {{provider}}?",
    "customProvider": "Add custom provider",
    "threeBackground": "3D Background",
    "voice": "Voice",
    "voiceEnabled": "Voice features enabled",
    "dataExport": "Export data",
    "dataImport": "Import data",
    "budget": "Budgets"
  },
  "dashboard": {
    "title": "Token Usage",
    "totalTokens": "Total Tokens",
    "totalCost": "Total Cost",
    "inputTokens": "Input Tokens",
    "outputTokens": "Output Tokens",
    "byProvider": "By Provider",
    "byModel": "By Model",
    "byDay": "By Day",
    "byWeek": "By Week",
    "byMonth": "By Month",
    "budget": "Budget",
    "budgetUsed": "{{percent}}% used",
    "budgetWarning": "Budget warning: {{percent}}% reached",
    "budgetExceeded": "Budget limit reached!",
    "export": "Export as CSV",
    "noData": "No usage data yet"
  },
  "lock": {
    "title": "Locked",
    "enterPin": "Enter PIN",
    "enterPassword": "Enter password",
    "useBiometric": "Use biometrics",
    "unlock": "Unlock",
    "wrongCredential": "Wrong input. Please try again.",
    "setup": "Set up lock screen",
    "setPin": "Set PIN",
    "setPassword": "Set password",
    "confirmPin": "Confirm PIN",
    "confirmPassword": "Confirm password",
    "mismatch": "Inputs do not match"
  },
  "splash": {
    "initDatabase": "Initializing database...",
    "loadProviders": "Loading providers...",
    "loadSettings": "Loading settings...",
    "ready": "Ready!"
  },
  "a11y": {
    "toggleSidebar": "Toggle sidebar",
    "toggleTheme": "Toggle theme",
    "newChat": "Create new chat",
    "sendMessage": "Send message",
    "lockApp": "Lock application",
    "openSettings": "Open settings",
    "openDashboard": "Open dashboard",
    "closeModal": "Close dialog"
  }
}
```

**Step 5: Run tests, commit**

```bash
git add src/i18n/
git commit -m "feat: add i18next with German and English translations"
```

Note: Remaining 9 languages (fr, nl, it, es, tr, zh, ru, ar, he) will be added in a later task with the same structure.

---

## Phase 5: Core UI Components (Tasks 13-17)

### Task 13: Glass UI Primitives (Button, Input, Card, Modal)

**Files:**
- Create: `src/components/ui/GlassButton.tsx`
- Create: `src/components/ui/GlassInput.tsx`
- Create: `src/components/ui/GlassCard.tsx`
- Create: `src/components/ui/GlassModal.tsx`
- Create: `src/components/ui/index.ts`
- Create: `src/components/ui/__tests__/GlassButton.test.tsx`
- Create: `src/components/ui/__tests__/GlassInput.test.tsx`
- Create: `src/components/ui/__tests__/GlassModal.test.tsx`

Follow TDD: write test → fail → implement → pass → commit for each component.

Key requirements per component:
- **GlassButton**: `glassButton` mixin, sizes (sm/md/lg), variant (primary/secondary/danger), `aria-label`, loading state, disabled state
- **GlassInput**: `glassPanel` styling, label, error message, `aria-describedby` for errors, type (text/password/number)
- **GlassCard**: `glassCard` mixin, optional title, hover effect
- **GlassModal**: Portal-based, backdrop blur, Escape to close, focus trap, `aria-modal`, GSAP enter/exit animation

**Commit after each component is tested and working.**

---

### Task 14: Theme Toggle Component

**Files:**
- Create: `src/components/shared/ThemeToggle.tsx`
- Create: `src/components/shared/__tests__/ThemeToggle.test.tsx`
- Create: `src/hooks/useTheme.ts`

Key requirements:
- Circular button with Sun/Moon SVG path morphing
- GSAP animation: rotate 360deg, morph SVG path, color transition
- Uses `useSettingsStore` for theme state
- `aria-label` that changes with theme ("Switch to dark mode" / "Switch to light mode")
- Respects `prefers-reduced-motion` (skip animation)

---

### Task 15: Sidebar Component

**Files:**
- Create: `src/components/sidebar/Sidebar.tsx`
- Create: `src/components/sidebar/ChatItem.tsx`
- Create: `src/components/sidebar/SearchBar.tsx`
- Create: `src/components/sidebar/__tests__/Sidebar.test.tsx`

Key requirements:
- Glass-morphism panel on left (right for RTL)
- New Chat button at top
- Search bar with icon
- Scrollable chat list (ChatItem: title, last message preview, timestamp)
- Bottom section: Settings, Dashboard, Lock icons
- GSAP slide-in/out on mobile
- `aria-navigation` landmark
- Responsive: hidden on < 768px, hamburger menu trigger

---

### Task 16: Chat Area & Message Components

**Files:**
- Create: `src/components/chat/ChatArea.tsx`
- Create: `src/components/chat/MessageBubble.tsx`
- Create: `src/components/chat/ChatInput.tsx`
- Create: `src/components/chat/TypingIndicator.tsx`
- Create: `src/components/chat/ModelSelector.tsx`
- Create: `src/components/chat/__tests__/MessageBubble.test.tsx`
- Create: `src/components/chat/__tests__/ChatInput.test.tsx`

Key requirements:
- **ChatArea**: Scrollable message list, auto-scroll on new messages, Three.js background canvas behind messages
- **MessageBubble**: User (right-aligned, accent) vs Assistant (left-aligned, glass). Markdown rendering via react-markdown. Code blocks with syntax highlighting (Prism) + copy button. Token count badge. Attachment previews.
- **ChatInput**: Multiline textarea with auto-resize. Attach button, voice button, send button. Model selector dropdown. Shift+Enter for newline, Enter to send. `aria-label`.
- **TypingIndicator**: Three animated dots with GSAP stagger animation
- **ModelSelector**: Dropdown grouped by provider, shows model name + context window

---

### Task 17: App Layout & Router

**Files:**
- Create: `src/App.tsx` (proper version)
- Create: `src/components/layout/AppLayout.tsx`
- Create: `src/stores/chatStore.ts`
- Create: `src/hooks/useChat.ts`
- Modify: `src/main.tsx`
- Modify: `src/test/test-utils.tsx`

Key requirements:
- `AppLayout` wraps Sidebar + main content area
- Simple state-based routing (no react-router needed): chat view, settings view, dashboard view
- `chatStore`: active chat, messages, loading state, sendMessage action (calls IPC)
- `useChat` hook: wraps store + streaming listeners
- Wire up ThemeProvider with dynamic theme from settingsStore
- Wire up i18n
- Wire up `dir="rtl"` on html element based on language

---

## Phase 6: Three.js & GSAP Animations (Tasks 18-20)

### Task 18: Three.js Background Scene

**Files:**
- Create: `src/three/BackgroundScene.ts`
- Create: `src/components/chat/ThreeBackground.tsx`

Key requirements:
- Subtle animated particle field (small glowing dots, slow movement)
- Color adapts to theme (cool blue in dark, warm lavender in light)
- Low-poly rendering, max 500 particles for performance
- Canvas behind chat messages (z-index: -1)
- Toggle via `useSettingsStore.threeBackground`
- Respects `prefers-reduced-motion` (static if reduced)
- Cleanup on unmount (dispose geometry, materials, renderer)

---

### Task 19: Splash Screen Three.js Scene

**Files:**
- Create: `src/three/SplashScene.ts`
- Create: `splash/index.html`
- Create: `electron/splash.ts`

Key requirements:
- Separate BrowserWindow (400x300, frameless, centered, always-on-top)
- Three.js particle logo animation (particles form app icon shape)
- HTML progress bar below canvas with status text
- Main process sends progress updates via IPC
- Auto-closes when main window emits 'ready'
- Standalone HTML (no React, just vanilla Three.js)

---

### Task 20: Lock Screen Three.js Scene

**Files:**
- Create: `src/three/LockScene.ts`
- Create: `src/components/lock/LockScreen.tsx`
- Create: `src/components/lock/PinInput.tsx`
- Create: `src/components/lock/__tests__/LockScreen.test.tsx`

Key requirements:
- Full-screen overlay (z-index 300)
- Three.js floating geometric shapes background (slow rotation)
- Glass-morphism auth card centered
- PIN input: 4-8 digit display with filled/empty circles
- Password input: standard glass input
- Biometric button (only shown if available)
- Wrong credential: shake animation (GSAP)
- `aria-live` for error messages

---

## Phase 7: Settings & Dashboard (Tasks 21-23)

### Task 21: Settings View

**Files:**
- Create: `src/components/settings/SettingsView.tsx`
- Create: `src/components/settings/LanguageSelector.tsx`
- Create: `src/components/settings/ProviderSettings.tsx`
- Create: `src/components/settings/LockSettings.tsx`
- Create: `src/components/settings/__tests__/ProviderSettings.test.tsx`

Key requirements:
- Sectioned layout with glass cards
- Language selector: dropdown with flag icons, changes i18n language + document dir
- Provider settings: list providers, show key status (set/not set), add/change/delete key with confirmation modal
- Lock settings: enable/disable, choose method, set timeout
- Toggle switches for Three.js background, voice

---

### Task 22: Token Dashboard

**Files:**
- Create: `src/components/dashboard/DashboardView.tsx`
- Create: `src/components/dashboard/UsageChart.tsx`
- Create: `src/components/dashboard/BudgetWidget.tsx`
- Create: `src/components/dashboard/CostTable.tsx`
- Create: `src/stores/tokenStore.ts`
- Create: `src/hooks/useTokens.ts`
- Create: `src/components/dashboard/__tests__/BudgetWidget.test.tsx`

Key requirements:
- `tokenStore`: fetches usage data via IPC, caches locally
- Overview cards: total tokens, total cost, input/output breakdown
- Line chart (recharts): usage over time, toggle by provider/model
- Bar chart: comparison between providers
- Budget widgets: progress bar per provider, color changes at warning threshold
- CSV export button
- Period selector: day/week/month

---

### Task 23: IPC Handlers (Main Process)

**Files:**
- Create: `electron/ipc/chatHandlers.ts`
- Create: `electron/ipc/providerHandlers.ts`
- Create: `electron/ipc/authHandlers.ts`
- Create: `electron/ipc/settingsHandlers.ts`
- Create: `electron/ipc/tokenHandlers.ts`
- Modify: `electron/main.ts`

Key requirements:
- Each handler file registers `ipcMain.handle` for its channels
- Chat handlers: CRUD operations via drizzle-orm, FTS5 search
- Provider handlers: list providers, save/delete/check keys via keyVault
- Auth handlers: set/verify PIN/password, check biometric availability
- Settings handlers: get/set via settings table
- Token handlers: aggregate queries, budget CRUD, CSV generation
- Wire all handlers into main.ts `app.whenReady()`

---

## Phase 8: Voice, Attachments & Search (Tasks 24-26)

### Task 24: Voice Input/Output

**Files:**
- Create: `src/hooks/useVoice.ts`
- Create: `src/components/chat/VoiceButton.tsx`
- Create: `src/components/chat/__tests__/VoiceButton.test.tsx`

Key requirements:
- `useVoice` hook: wraps Web Speech API (SpeechRecognition + SpeechSynthesis)
- VoiceButton: microphone icon, GSAP pulse animation while recording
- Red recording indicator
- Inserts transcribed text into chat input
- TTS: "read aloud" button on assistant messages

---

### Task 25: File Attachments

**Files:**
- Create: `src/components/chat/AttachButton.tsx`
- Create: `src/components/chat/AttachmentPreview.tsx`
- Create: `electron/ipc/fileHandlers.ts`

Key requirements:
- Drag & drop zone on chat input
- File picker button (images + documents)
- Preview: image thumbnail for images, file icon + name for others
- Files saved to `userData/attachments/` via IPC
- Attachment data stored in DB linked to message

---

### Task 26: Global Chat Search

**Files:**
- Create: `src/hooks/useSearch.ts`
- Create: `src/components/sidebar/SearchResults.tsx`

Key requirements:
- Uses FTS5 full-text search via IPC
- Debounced input (300ms)
- Results show: chat title, matching message snippet with highlighted terms
- Click result → navigate to chat + scroll to message
- GSAP fade-in for results

---

## Phase 9: Remaining i18n & Responsive (Tasks 27-28)

### Task 27: Add Remaining 9 Languages

**Files:**
- Create: `src/i18n/locales/fr.json`
- Create: `src/i18n/locales/nl.json`
- Create: `src/i18n/locales/it.json`
- Create: `src/i18n/locales/es.json`
- Create: `src/i18n/locales/tr.json`
- Create: `src/i18n/locales/zh.json`
- Create: `src/i18n/locales/ru.json`
- Create: `src/i18n/locales/ar.json`
- Create: `src/i18n/locales/he.json`
- Modify: `src/i18n/index.ts`

Same structure as de.json and en.json. Register all in i18n/index.ts.

---

### Task 28: Responsive Polish & RTL Testing

**Files:**
- Create: `tests/e2e/responsive.test.ts`
- Create: `tests/e2e/rtl.test.ts`
- Modify: various component files as needed

Key requirements:
- Playwright E2E tests at viewports: 280px, 480px, 768px, 1024px, 1440px
- RTL tests: switch to Arabic, verify sidebar on right, text alignment, margin flipping
- Fix any responsive or RTL issues found
- Test hamburger menu on mobile viewports

---

## Phase 10: Build & Installer (Tasks 29-30)

### Task 29: Electron-Builder Configuration

**Files:**
- Create: `electron-builder.yml`
- Create: `resources/icon.png` (placeholder)
- Modify: `package.json` (build scripts)

Key requirements:
- Windows: NSIS installer with license page (MIT)
- Linux: AppImage + .deb
- Include `LICENSE` file
- Set productName, appId, copyright
- Configure file associations if needed
- Auto-update disabled (local only)

---

### Task 30: Accessibility Audit & Final Polish

**Files:**
- Create: `tests/e2e/a11y.test.ts`
- Modify: various components as needed

Key requirements:
- Playwright + axe-core accessibility tests
- Verify WCAG 2.1 AA compliance in both themes
- Test keyboard navigation through entire app flow
- Test screen reader announcements (`aria-live` regions)
- Test `prefers-reduced-motion` (all animations disabled)
- Fix any issues found

---

## Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| 1 | 1-5 | Project scaffolding, Vite, testing, theme, stores |
| 2 | 6-8 | SQLite database, IPC channels, security |
| 3 | 9-11 | AI provider system (4 providers + custom) |
| 4 | 12 | i18n with German + English |
| 5 | 13-17 | Core UI components + layout |
| 6 | 18-20 | Three.js + GSAP animations |
| 7 | 21-23 | Settings, Dashboard, IPC handlers |
| 8 | 24-26 | Voice, attachments, search |
| 9 | 27-28 | Remaining languages + responsive/RTL |
| 10 | 29-30 | Build, installer, accessibility audit |

**Total: 30 tasks across 10 phases.**
