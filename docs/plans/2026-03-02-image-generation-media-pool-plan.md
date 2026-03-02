# Image Generation + Media Pool Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add AI image generation (OpenAI DALL-E 3, Google Imagen) to the chat with skeleton loading, lightbox display, and a Media Pool page with justified gallery and pagination.

**Architecture:** Separate `imageGenService.ts` in the main process handles provider-specific API calls and returns base64 images. Images are stored as `MessageAttachment` with `generated: true`. A new `MediaPoolView` aggregates all generated media from chatStore into a justified gallery with pagination. `/image` slash command and a dedicated button in ChatInput trigger generation.

**Tech Stack:** Electron IPC, styled-components, Zustand, react-i18next, vitest

---

### Task 1: IPC Channel

**Files:**
- Modify: `electron/ipc/channels.ts`
- Test: `electron/ipc/__tests__/channels.test.ts`

Add the `IMAGE_GENERATE` channel constant.

```ts
// In channels.ts, after TTS_EXPORT line:
  // Image Generation
  IMAGE_GENERATE: 'image:generate',
```

```ts
// In channels.test.ts, add new test:
  it('has image generation channels', () => {
    expect(IPC_CHANNELS.IMAGE_GENERATE).toBe('image:generate');
  });
```

Run: `npx vitest run electron/ipc/__tests__/channels.test.ts`

---

### Task 2: Image Generation Service

**Files:**
- Create: `electron/services/imageGenService.ts`
- Create: `electron/services/__tests__/imageGenService.test.ts`

The service routes to OpenAI DALL-E 3 or Google Gemini Image based on provider parameter.

```ts
// electron/services/imageGenService.ts
import type { KeyVault } from '../keyVault';

export async function imageGenerate(
  prompt: string,
  provider: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  switch (provider) {
    case 'openai':
      return openaiImageGen(prompt, keyVault);
    case 'google':
      return googleImageGen(prompt, keyVault);
    default:
      throw new Error(`Image generation not supported for provider: ${provider}`);
  }
}

async function openaiImageGen(
  prompt: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  const apiKey = keyVault.getKey('openai');
  if (!apiKey) throw new Error('OpenAI API key not configured');

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`OpenAI image generation error ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error('OpenAI returned no image data');

  return { image: `data:image/png;base64,${b64}` };
}

async function googleImageGen(
  prompt: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  const apiKey = keyVault.getKey('google');
  if (!apiKey) throw new Error('Google API key not configured');

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Google image generation error ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const inlineData = json.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) throw new Error('Google returned no image data');

  const mime = inlineData.mimeType || 'image/png';
  return { image: `data:${mime};base64,${inlineData.data}` };
}

/** List of providers that support image generation. */
export const IMAGE_PROVIDERS = ['openai', 'google'] as const;
```

Test file:

```ts
// electron/services/__tests__/imageGenService.test.ts
import { describe, it, expect } from 'vitest';
import { IMAGE_PROVIDERS } from '../imageGenService';

describe('imageGenService', () => {
  it('exports IMAGE_PROVIDERS with openai and google', () => {
    expect(IMAGE_PROVIDERS).toContain('openai');
    expect(IMAGE_PROVIDERS).toContain('google');
    expect(IMAGE_PROVIDERS).toHaveLength(2);
  });
});
```

Run: `npx vitest run electron/services/__tests__/imageGenService.test.ts`

---

### Task 3: Image Generation IPC Handler

**Files:**
- Create: `electron/ipc/imageHandlers.ts`
- Modify: `electron/main.ts`

```ts
// electron/ipc/imageHandlers.ts
import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';
import { imageGenerate } from '../services/imageGenService';
import type { KeyVault } from '../keyVault';

export function registerImageHandlers(keyVault: KeyVault): void {
  ipcMain.handle(
    IPC_CHANNELS.IMAGE_GENERATE,
    async (_event, params: { prompt: string; provider: string }) => {
      try {
        const result = await imageGenerate(params.prompt, params.provider, keyVault);
        return { success: true, image: result.image };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  );
}
```

In `electron/main.ts`, after the `registerTtsHandlers(keyVault);` line add:

```ts
import { registerImageHandlers } from './ipc/imageHandlers';
// ...
registerImageHandlers(keyVault);
```

---

### Task 4: Preload Bridge

**Files:**
- Modify: `electron/preload.ts`

After the `ttsExport` line, add:

```ts
  // Image Generation
  imageGenerate: (params: { prompt: string; provider: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.IMAGE_GENERATE, params),
```

---

### Task 5: MessageAttachment `generated` Flag

**Files:**
- Modify: `src/stores/chatStore.ts`

Add `generated?: boolean` to the `MessageAttachment` interface:

```ts
export interface MessageAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  extractedText?: string;
  generated?: boolean;  // true = AI-generated media
}
```

---

### Task 6: Image Generation in useChat

**Files:**
- Modify: `src/hooks/useChat.ts`

Add a `generateImage` callback that:
1. Creates a user message with the prompt text
2. Sets a `isGeneratingImage` state
3. Calls `window.electronAPI.imageGenerate({ prompt, provider })`
4. On success: creates an assistant message with the image as a `generated: true` attachment
5. On error: shows toast

Also modify `sendMessage` to detect `/image ` prefix and route to `generateImage`.

Add to useChat's return type:
```ts
isGeneratingImage: boolean;
generateImage: (prompt: string, provider: string) => Promise<void>;
```

Key implementation inside useChat:

```ts
const [isGeneratingImage, setIsGeneratingImage] = useState(false);

const generateImage = useCallback(async (prompt: string, provider: string) => {
  if (!activeChatId || isGeneratingImage) return;

  setIsGeneratingImage(true);

  // Add user message with prompt
  const userMsg: Message = {
    id: uuidv4(),
    chatId: activeChatId,
    role: 'user',
    content: `/image ${prompt}`,
    tokensInput: 0,
    tokensOutput: 0,
    cost: 0,
    createdAt: Date.now(),
  };
  addMessage(userMsg);

  try {
    const result = await (window as any).electronAPI.imageGenerate({ prompt, provider });
    if (!result.success) throw new Error(result.error || 'Image generation failed');

    const attachment: MessageAttachment = {
      id: uuidv4(),
      filename: `image-${Date.now()}.png`,
      mimeType: 'image/png',
      size: Math.round(result.image.length * 0.75), // approx base64 size
      dataUrl: result.image,
      generated: true,
    };

    const assistantMsg: Message = {
      id: uuidv4(),
      chatId: activeChatId,
      role: 'assistant',
      content: '',
      tokensInput: 0,
      tokensOutput: 0,
      cost: 0,
      createdAt: Date.now(),
      attachments: [attachment],
    };
    addMessage(assistantMsg);
  } catch (err) {
    addToast({
      type: 'error',
      message: err instanceof Error ? err.message : i18n.t('chat.imageGenError'),
    });
  } finally {
    setIsGeneratingImage(false);
  }
}, [activeChatId, isGeneratingImage, addMessage, addToast]);
```

Modify `sendMessage` to detect `/image` prefix:

```ts
// Inside the existing sendMessage callback, at the very top before any other logic:
if (content.startsWith('/image ')) {
  const prompt = content.slice(7).trim();
  if (prompt) {
    const imageProvider = useSettingsStore.getState().imageProvider || 'openai';
    generateImage(prompt, imageProvider);
  }
  return;
}
```

---

### Task 7: Settings — Image Provider Selection

**Files:**
- Modify: `src/stores/settingsStore.ts`

Add `imageProvider` to the settings store (default: `'openai'`):

```ts
imageProvider: string;
setImageProvider: (provider: string) => void;
```

In the default state: `imageProvider: 'openai'`
In the persist partialize: include `imageProvider`

---

### Task 8: ChatInput — Image Button + /image Detection

**Files:**
- Modify: `src/components/chat/ChatInput.tsx`

Add a new `ImageButton` next to the existing `AttachButton`. The button:
- SVG icon: a simple picture/landscape icon (16×16)
- Disabled when `isGeneratingImage` is true
- On click: `onSend('/image ' + currentInputValue)` (reuses existing send flow, which will detect `/image` prefix in useChat)

Also add `isGeneratingImage` prop to ChatInput and forward from ChatArea.

The button can be simple — the `/image` prefix detection in useChat does the real work.

```tsx
// New prop:
interface ChatInputProps {
  // existing props...
  isGeneratingImage?: boolean;
}

// New styled component (next to AttachButton's position):
const ImageGenButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  flex-shrink: 0;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.primary};
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

// SVG icon inside:
const ImageIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

// Render next to AttachButton:
<ImageGenButton
  type="button"
  title={t('chat.generateImage')}
  disabled={loading || isGeneratingImage}
  onClick={() => {
    const text = value.trim();
    if (text) {
      onSend(`/image ${text}`);
      setValue('');
    }
  }}
>
  <ImageIcon />
</ImageGenButton>
```

---

### Task 9: Skeleton Loading in MessageBubble

**Files:**
- Modify: `src/components/chat/MessageBubble.tsx`

When a message has `role === 'assistant'` and no content and no attachments yet but the parent is still generating (`isGeneratingImage`), show a skeleton placeholder.

Add to ChatArea: pass `isGeneratingImage` to the last assistant message's `MessageBubble` as a new prop.

In MessageBubble, add the skeleton:

```tsx
const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const ImageSkeleton = styled.div`
  width: 256px;
  height: 256px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.glass.background} 25%,
    ${({ theme }) => theme.glass.backgroundHover} 50%,
    ${({ theme }) => theme.glass.background} 75%
  );
  background-size: 200% 100%;
  animation: ${shimmer} 1.5s ease-in-out infinite;
`;
```

Show it when `isGeneratingImage && !content && (!attachments || attachments.length === 0)`.

---

### Task 10: Props Threading (App → ChatArea → MessageBubble)

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/chat/ChatArea.tsx`

In App.tsx:
- Destructure `isGeneratingImage` and `generateImage` from `useChat()`
- Pass `isGeneratingImage` to `ChatArea`

In ChatArea:
- Add `isGeneratingImage` to `ChatAreaProps`
- Pass to `ChatInput` as `isGeneratingImage`
- Pass to the last MessageBubble if it's the streaming/generating bubble

---

### Task 11: Media Pool View

**Files:**
- Create: `src/components/media/MediaPoolView.tsx`

The MediaPoolView:
1. Reads all messages from `useChatStore`
2. Extracts all attachments where `generated === true`
3. Displays them in a justified gallery (row-based layout)
4. Pagination: 30 items per page
5. Filter chips: All / Images / Audio
6. Click opens existing Lightbox

Justified gallery algorithm:
- Target row height: ~200px
- For each row, pack images until the row exceeds container width
- Scale all images in the row to equal height so they exactly fill the width

```tsx
// src/components/media/MediaPoolView.tsx
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassPanel } from '@/styles/glass';
import { useChatStore, type MessageAttachment } from '@/stores/chatStore';
import { Lightbox } from '@/components/chat/Lightbox';

const ITEMS_PER_PAGE = 30;
const TARGET_ROW_HEIGHT = 200;
const GAP = 4;

type MediaFilter = 'all' | 'images' | 'audio';

interface MediaItem {
  attachment: MessageAttachment;
  chatId: string;
  messageId: string;
  createdAt: number;
}

// Styled components...
const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
`;

const Title = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
`;

const FilterBar = styled.div`
  display: flex;
  gap: 6px;
`;

const FilterChip = styled.button<{ $active: boolean }>`
  padding: 4px 12px;
  border-radius: 9999px;
  border: 1px solid ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.glass.border};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary + '20' : 'transparent'};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.colors.textSecondary};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: 600;
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    background: ${({ theme }) => theme.colors.primary}15;
  }
`;

const GalleryScroll = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: ${({ theme }) => `0 ${theme.spacing.md} ${theme.spacing.md}`};
`;

const GalleryRow = styled.div`
  display: flex;
  gap: ${GAP}px;
  margin-bottom: ${GAP}px;
`;

const Thumb = styled.button`
  border: none;
  padding: 0;
  cursor: pointer;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  overflow: hidden;
  transition: opacity 150ms;

  &:hover { opacity: 0.85; }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const AudioThumb = styled.button`
  ${glassPanel}
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: none;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  gap: 6px;

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }
`;

const Pagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
  border-top: 1px solid ${({ theme }) => theme.glass.border};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const PageButton = styled.button`
  ${glassPanel}
  padding: 4px 12px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-family: ${({ theme }) => theme.typography.fontFamily};
`;

export const MediaPoolView: React.FC = () => {
  const { t } = useTranslation();
  const messages = useChatStore((s) => s.messages);
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [page, setPage] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  // Collect all generated media from messages
  const allMedia = useMemo(() => {
    const items: MediaItem[] = [];
    for (const msg of messages) {
      if (!msg.attachments) continue;
      for (const att of msg.attachments) {
        if (!att.generated) continue;
        items.push({
          attachment: att,
          chatId: msg.chatId,
          messageId: msg.id,
          createdAt: msg.createdAt,
        });
      }
    }
    // Sort newest first
    items.sort((a, b) => b.createdAt - a.createdAt);
    return items;
  }, [messages]);

  // Filter
  const filteredMedia = useMemo(() => {
    if (filter === 'images') return allMedia.filter((m) => m.attachment.mimeType.startsWith('image/'));
    if (filter === 'audio') return allMedia.filter((m) => m.attachment.mimeType.startsWith('audio/'));
    return allMedia;
  }, [allMedia, filter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredMedia.length / ITEMS_PER_PAGE));
  const pageItems = filteredMedia.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

  // Image items only (for lightbox)
  const imageItems = pageItems.filter((m) => m.attachment.mimeType.startsWith('image/'));

  // Observe container width for justified layout
  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Justified layout: pack images into rows
  const rows = useMemo(() => {
    const result: { item: MediaItem; width: number; height: number }[][] = [];
    let currentRow: { item: MediaItem; width: number; height: number }[] = [];
    let rowWidth = 0;
    const availableWidth = containerWidth;

    for (const item of pageItems) {
      const isImage = item.attachment.mimeType.startsWith('image/');
      // Assume square aspect for generated images, 2:1 for audio
      const aspectRatio = isImage ? 1 : 2;
      const itemWidth = TARGET_ROW_HEIGHT * aspectRatio;

      currentRow.push({ item, width: itemWidth, height: TARGET_ROW_HEIGHT });
      rowWidth += itemWidth + (currentRow.length > 1 ? GAP : 0);

      if (rowWidth >= availableWidth) {
        // Scale row to fit
        const totalGap = (currentRow.length - 1) * GAP;
        const scale = (availableWidth - totalGap) / (rowWidth - totalGap);
        const scaledHeight = Math.floor(TARGET_ROW_HEIGHT * scale);
        result.push(currentRow.map((r) => ({
          ...r,
          width: Math.floor(r.width * scale),
          height: scaledHeight,
        })));
        currentRow = [];
        rowWidth = 0;
      }
    }
    // Last incomplete row
    if (currentRow.length > 0) {
      result.push(currentRow);
    }
    return result;
  }, [pageItems, containerWidth]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(Math.max(0, Math.min(newPage, totalPages - 1)));
  }, [totalPages]);

  // Reset page on filter change
  useEffect(() => { setPage(0); }, [filter]);

  return (
    <Container>
      <Header>
        <Title>{t('media.title')}</Title>
        <FilterBar>
          <FilterChip $active={filter === 'all'} onClick={() => setFilter('all')}>
            {t('media.all')}
          </FilterChip>
          <FilterChip $active={filter === 'images'} onClick={() => setFilter('images')}>
            {t('media.images')}
          </FilterChip>
          <FilterChip $active={filter === 'audio'} onClick={() => setFilter('audio')}>
            {t('media.audio')}
          </FilterChip>
        </FilterBar>
      </Header>

      {filteredMedia.length === 0 ? (
        <EmptyState>{t('media.noMedia')}</EmptyState>
      ) : (
        <GalleryScroll ref={galleryRef}>
          {rows.map((row, rowIndex) => (
            <GalleryRow key={rowIndex}>
              {row.map(({ item, width, height }) => {
                const isImage = item.attachment.mimeType.startsWith('image/');
                if (isImage) {
                  const imgIdx = imageItems.findIndex((i) => i.attachment.id === item.attachment.id);
                  return (
                    <Thumb
                      key={item.attachment.id}
                      style={{ width, height }}
                      onClick={() => setLightboxIndex(imgIdx)}
                    >
                      <img
                        src={item.attachment.dataUrl}
                        alt={item.attachment.filename}
                        loading="lazy"
                      />
                    </Thumb>
                  );
                }
                return (
                  <AudioThumb
                    key={item.attachment.id}
                    style={{ width, height }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                    {item.attachment.filename}
                  </AudioThumb>
                );
              })}
            </GalleryRow>
          ))}
        </GalleryScroll>
      )}

      {totalPages > 1 && (
        <Pagination>
          <PageButton disabled={page === 0} onClick={() => handlePageChange(page - 1)}>
            ←
          </PageButton>
          <span>{t('media.page', { current: page + 1, total: totalPages })}</span>
          <PageButton disabled={page >= totalPages - 1} onClick={() => handlePageChange(page + 1)}>
            →
          </PageButton>
        </Pagination>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          attachments={imageItems.map((i) => i.attachment)}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </Container>
  );
};
```

---

### Task 12: Navigation — View Type + TitleBar + Sidebar

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/layout/TitleBar.tsx`
- Modify: `src/components/sidebar/Sidebar.tsx`

**App.tsx:**

1. Add `'media'` to the `View` type:
```ts
type View = 'chat' | 'settings' | 'dashboard' | 'about' | 'compare' | 'media';
```

2. Import `MediaPoolView`:
```ts
import { MediaPoolView } from '@/components/media/MediaPoolView';
```

3. In `renderMainView()`, add before the chat fallback:
```ts
if (view === 'media') return <MediaPoolView />;
```

4. Pass `onMedia={() => setView('media')}` to `Sidebar` and `AppLayout`.

**TitleBar.tsx:**

In the `view` menu items array, add after the "Toggle Theme" entry:
```ts
{ label: t('menu.mediaPool'), action: () => onMedia?.() },
'separator',
```

Add `onMedia?: () => void` to `TitleBarProps`.
Thread from `AppLayout` which gets it from `App.tsx`.

**Sidebar.tsx:**

Add `onMedia?: () => void` to `SidebarProps`.

In BottomSection, add a new IconButton before the Settings button:
```tsx
<IconButton aria-label={t('a11y.openMediaPool')} type="button" onClick={onMedia}>
  <GalleryIcon />
</IconButton>
```

GalleryIcon SVG:
```tsx
const GalleryIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);
```

---

### Task 13: i18n — All 11 Locales

**Files:**
- Modify: all 11 locale JSON files in `src/i18n/locales/`

New keys to add:

**English (`en.json`):**
```json
"chat": {
  "generateImage": "Generate image",
  "generatingImage": "Generating image...",
  "imageGenError": "Image generation failed"
},
"media": {
  "title": "Media Pool",
  "all": "All",
  "images": "Images",
  "audio": "Audio",
  "noMedia": "No media yet",
  "page": "Page {{current}} of {{total}}"
},
"menu": {
  "mediaPool": "Media Pool"
},
"a11y": {
  "openMediaPool": "Open media pool"
}
```

**German (`de.json`):**
```json
"chat": {
  "generateImage": "Bild generieren",
  "generatingImage": "Bild wird generiert...",
  "imageGenError": "Bildgenerierung fehlgeschlagen"
},
"media": {
  "title": "Medienpool",
  "all": "Alle",
  "images": "Bilder",
  "audio": "Audio",
  "noMedia": "Keine Medien vorhanden",
  "page": "Seite {{current}} von {{total}}"
},
"menu": {
  "mediaPool": "Medienpool"
},
"a11y": {
  "openMediaPool": "Medienpool öffnen"
}
```

Translate appropriately for: fr, nl, it, es, tr, zh, ru, ar, he.

---

### Task 14: Tests

**Files:**
- Create: `src/components/media/__tests__/MediaPoolView.test.tsx`
- Modify: `electron/ipc/__tests__/channels.test.ts` (already done in Task 1)
- Modify: `src/hooks/__tests__/useVoice.test.ts` (no changes needed)

**MediaPoolView test:**

```tsx
// src/components/media/__tests__/MediaPoolView.test.tsx
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { MediaPoolView } from '../MediaPoolView';
import { useChatStore } from '@/stores/chatStore';

describe('MediaPoolView', () => {
  beforeEach(() => {
    useChatStore.getState().reset();
  });

  it('shows empty state when no generated media', () => {
    render(<MediaPoolView />);
    expect(screen.getByText(/no media/i)).toBeInTheDocument();
  });

  it('shows filter chips', () => {
    render(<MediaPoolView />);
    expect(screen.getByText(/all/i)).toBeInTheDocument();
    expect(screen.getByText(/images/i)).toBeInTheDocument();
    expect(screen.getByText(/audio/i)).toBeInTheDocument();
  });

  it('displays generated image attachments', () => {
    useChatStore.setState({
      messages: [{
        id: 'msg-1',
        chatId: 'chat-1',
        role: 'assistant',
        content: '',
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments: [{
          id: 'att-1',
          filename: 'image.png',
          mimeType: 'image/png',
          size: 1000,
          dataUrl: 'data:image/png;base64,test',
          generated: true,
        }],
      }],
    });
    render(<MediaPoolView />);
    // Should find image, not empty state
    expect(screen.queryByText(/no media/i)).not.toBeInTheDocument();
  });

  it('does not show non-generated attachments', () => {
    useChatStore.setState({
      messages: [{
        id: 'msg-1',
        chatId: 'chat-1',
        role: 'user',
        content: 'hello',
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments: [{
          id: 'att-1',
          filename: 'photo.jpg',
          mimeType: 'image/jpeg',
          size: 500,
          dataUrl: 'data:image/jpeg;base64,test',
          // no generated flag
        }],
      }],
    });
    render(<MediaPoolView />);
    expect(screen.getByText(/no media/i)).toBeInTheDocument();
  });
});
```

Run: `npx vitest run`

---

### Task 15: Final Verification

Run full test suite:
```bash
npx vitest run
npx tsc --noEmit
```

Expected: All tests pass, no TypeScript errors.

Manual verification:
1. Set OpenAI or Google API key in settings
2. Type `/image a sunset over mountains` in chat → skeleton appears → image loads
3. Click the image → lightbox opens
4. Click Image button with text → same behavior
5. Open Media Pool (sidebar icon or View menu) → generated image appears
6. Filter chips toggle correctly
7. Pagination works when >30 items
