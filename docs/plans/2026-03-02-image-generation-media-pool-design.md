# Image Generation + Media Pool — Design

## Goal

Add AI image generation (OpenAI DALL-E 3, Google Imagen) to the chat with skeleton loading states, lightbox display, and a dedicated Media Pool page showing all generated media in a justified gallery with pagination.

## Architecture

Separate `imageGenService.ts` in the main process (like `ttsService.ts`). Image generation has a fundamentally different API shape than chat completions (no streaming, different endpoints, returns binary data) — keeping it in its own service is cleaner than extending `BaseProvider.sendMessage()`.

Generated images are stored as regular chat attachments (`MessageAttachment`) with a new `generated: true` flag. The Media Pool aggregates these from all chat messages — no separate media table needed.

## Image Generation Flow

```
User: "/image sunset over mountains" OR clicks Image-Button + enters prompt
  → ChatInput detects /image prefix OR image-mode
  → useChat sends IPC "image:generate" (not "message:stream")
  → Main Process: imageGenService routes to provider (DALL-E / Imagen)
  → Returns: { image: "data:image/png;base64,..." }
  → Stored as assistant message with generated attachment
  → MessageBubble shows image (skeleton during generation)
```

## Provider Support

| Provider | API Endpoint | Model | Output |
|----------|-------------|-------|--------|
| OpenAI | `/v1/images/generations` | dall-e-3 | PNG base64 |
| Google | Gemini `generateContent` with `responseModalities: ['IMAGE']` | gemini-2.0-flash-exp | PNG base64 |

Provider selection: User picks from available providers (those with API keys set). Falls back to first available.

## Components

### 1. Image Generation Service (`electron/services/imageGenService.ts`)

- `imageGenerate(prompt, provider, keyVault)` → `{ image: string }` (base64 data URL)
- Provider routing: OpenAI → DALL-E 3 API, Google → Gemini Image API
- Uses existing `keyVault.getKey()` for API keys

### 2. IPC Layer

- Channel: `IMAGE_GENERATE: 'image:generate'`
- Handler in `electron/ipc/imageHandlers.ts`
- Preload: `imageGenerate(params)` → `Promise<{ image: string }>`

### 3. ChatInput Changes

- New **Image Button** (picture icon) next to Attach button
- `/image <prompt>` detection in `handleSend`
- Provider dropdown when multiple image-capable providers have keys
- Button disabled during generation

### 4. Skeleton Loading in MessageBubble

- New `ImageSkeleton` styled component: pulsing rectangle (256×256 or aspect-ratio placeholder)
- Shows while `isGeneratingImage` is true for this message
- Replaced by actual image when generation completes

### 5. MessageAttachment Extension

```ts
export interface MessageAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  extractedText?: string;
  generated?: boolean;  // NEW: true = AI-generated, false/undefined = user upload
}
```

### 6. Media Pool View (`src/components/media/MediaPoolView.tsx`)

**Navigation:**
- New view type `'media'` in App.tsx
- TitleBar View menu: "Medienpool" entry
- Sidebar BottomSection: Gallery icon button

**Layout:**
- Justified gallery (row-based, equal height, variable width — like Google Photos)
- Responsive: recalculates on window resize
- Filter chips: All / Images / Audio
- Sort: newest first
- Pagination: 30 items per page, prev/next buttons

**Data source:** Reads all messages from chatStore, filters attachments where `generated === true`, flattens into a single sorted list.

**Lightbox:** Reuses existing `Lightbox.tsx` component on click.

### 7. i18n Keys

New keys across all 11 locales:
- `chat.generateImage` — "Bild generieren" / "Generate image"
- `chat.generatingImage` — "Bild wird generiert..." / "Generating image..."
- `chat.imagePromptPlaceholder` — "Bildbeschreibung eingeben..." / "Describe the image..."
- `media.title` — "Medienpool" / "Media Pool"
- `media.all` — "Alle" / "All"
- `media.images` — "Bilder" / "Images"
- `media.audio` — "Audio" / "Audio"
- `media.noMedia` — "Keine Medien vorhanden" / "No media yet"
- `media.page` — "Seite {{current}} von {{total}}" / "Page {{current}} of {{total}}"
- `menu.mediaPool` — "Medienpool" / "Media Pool"
- `a11y.openMediaPool` — "Medienpool öffnen" / "Open media pool"

## Testing

- `electron/services/__tests__/imageGenService.test.ts` — Provider routing, format helper
- `src/components/media/__tests__/MediaPoolView.test.tsx` — Rendering, pagination, filters
- `electron/ipc/__tests__/channels.test.ts` — IMAGE_GENERATE channel
- Existing useVoice/MessageBubble tests updated for `generated` flag

## Verification

1. `npx vitest run` — all tests green
2. Set OpenAI key → type "/image a cat" → skeleton appears → image loads in chat
3. Click image → lightbox opens
4. Open Media Pool → generated image appears in gallery
5. Pagination works with 30+ items
6. Filter chips toggle between All/Images/Audio
