import { ipcMain, dialog, BrowserWindow, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { IPC_CHANNELS } from './channels';

interface ExportMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  modelId?: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

interface BulkExportChat {
  chat: { id: string; title: string | null };
  messages: ExportMessage[];
}

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 50).trim() || 'Chat';
}

export function registerDataHandlers(): void {
  // Bulk Export — ZIP with individual JSON files
  ipcMain.handle(
    IPC_CHANNELS.DATA_EXPORT_BULK,
    async (_event, request: { chats: BulkExportChat[] }) => {
      const { chats } = request;
      if (!chats || chats.length === 0) {
        return { success: false, error: 'No chats to export' };
      }

      const win = BrowserWindow.getFocusedWindow();
      const { canceled, filePath } = await dialog.showSaveDialog(win!, {
        defaultPath: `chat-export-${new Date().toISOString().slice(0, 10)}.zip`,
        filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
      });

      if (canceled || !filePath) {
        return { success: false, canceled: true };
      }

      try {
        const zip = new JSZip();
        const usedNames = new Map<string, number>();

        for (const entry of chats) {
          const title = entry.chat.title || 'Chat';
          const safeName = sanitizeFilename(title);

          // Date prefix from first message or now
          const firstTs = entry.messages[0]?.createdAt;
          const datePrefix = new Date(firstTs || Date.now()).toISOString().slice(0, 10);

          const baseName = `${datePrefix}-${safeName}`;
          const count = usedNames.get(baseName) || 0;
          usedNames.set(baseName, count + 1);
          const fileName = count === 0
            ? `${baseName}.json`
            : `${baseName}-${count + 1}.json`;

          const data = {
            chat: {
              id: entry.chat.id,
              title,
              exportedAt: new Date().toISOString(),
            },
            messages: entry.messages.map((m) => ({
              role: m.role,
              content: m.content,
              createdAt: new Date(m.createdAt).toISOString(),
              modelId: m.modelId || null,
              tokensInput: m.tokensInput,
              tokensOutput: m.tokensOutput,
              cost: m.cost,
            })),
          };

          zip.file(fileName, JSON.stringify(data, null, 2));
        }

        const buffer = await zip.generateAsync({ type: 'nodebuffer' });
        fs.writeFileSync(filePath, buffer);
        shell.showItemInFolder(filePath);
        return { success: true, filePath, count: chats.length };
      } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : String(err) };
      }
    }
  );

  // Import — open file dialog, read + validate JSON files
  ipcMain.handle(IPC_CHANNELS.DATA_IMPORT_OPEN, async () => {
    const win = BrowserWindow.getFocusedWindow();
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true, chats: [], errors: [] };
    }

    const imported: unknown[] = [];
    const errors: string[] = [];

    for (const filePath of result.filePaths) {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(raw);

        // Validate schema
        if (
          !data.chat ||
          typeof data.chat !== 'object' ||
          !Array.isArray(data.messages)
        ) {
          errors.push(path.basename(filePath));
          continue;
        }

        // Validate messages have required fields
        const validMessages = data.messages.every(
          (m: Record<string, unknown>) =>
            typeof m.role === 'string' &&
            typeof m.content === 'string' &&
            (typeof m.createdAt === 'string' || typeof m.createdAt === 'number')
        );

        if (!validMessages) {
          errors.push(path.basename(filePath));
          continue;
        }

        imported.push(data);
      } catch {
        errors.push(path.basename(filePath));
      }
    }

    return { success: true, chats: imported, errors };
  });
}
