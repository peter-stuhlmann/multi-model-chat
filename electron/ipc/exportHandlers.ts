import { ipcMain, dialog, BrowserWindow, shell } from 'electron';
import fs from 'fs';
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

interface ExportRequest {
  chat: { id: string; title: string | null };
  messages: ExportMessage[];
  format: 'pdf' | 'csv' | 'json' | 'txt';
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString();
}

function roleLabel(role: string): string {
  switch (role) {
    case 'user': return 'User';
    case 'assistant': return 'Assistant';
    case 'system': return 'System';
    default: return role;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const roleColors: Record<string, string> = {
  user: '#7c6cf7',
  assistant: '#00cec9',
  system: '#888888',
};

export function buildPdfHtml(title: string, messages: ExportMessage[]): string {
  const safeTitle = escapeHtml(title);

  const msgBlocks = messages.map((msg) => {
    const color = roleColors[msg.role] || '#333';
    const label = roleLabel(msg.role);
    const time = formatTimestamp(msg.createdAt);
    const content = escapeHtml(msg.content).replace(/\n/g, '<br>');

    const metaParts: string[] = [];
    if (msg.tokensInput || msg.tokensOutput) {
      metaParts.push(`Tokens: ${msg.tokensInput} in / ${msg.tokensOutput} out`);
    }
    if (msg.cost > 0) {
      metaParts.push(`Cost: $${msg.cost.toFixed(6)}`);
    }
    if (msg.modelId) {
      metaParts.push(msg.modelId);
    }

    const metaHtml = metaParts.length > 0
      ? `<div class="meta">${metaParts.join('  &middot;  ')}</div>`
      : '';

    return `<div class="msg">
  <div class="header" style="color:${color}">${label}  &mdash;  ${time}</div>
  <div class="content">${content}</div>
  ${metaHtml}
</div>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; margin: 40px; color: #222; font-size: 11px; line-height: 1.5; }
  h1 { text-align: center; font-size: 18px; margin-bottom: 4px; }
  .subtitle { text-align: center; color: #888; font-size: 9px; margin-bottom: 24px; }
  .msg { margin-bottom: 16px; }
  .header { font-weight: bold; font-size: 10px; margin-bottom: 2px; }
  .content { font-size: 10px; white-space: pre-wrap; }
  .meta { font-size: 8px; color: #999; margin-top: 2px; }
</style>
</head><body>
<h1>${safeTitle}</h1>
<div class="subtitle">Exported: ${new Date().toLocaleString()}</div>
${msgBlocks}
</body></html>`;
}

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function generatePDF(
  filePath: string,
  title: string,
  messages: ExportMessage[],
): Promise<{ success: boolean; filePath: string }> {
  const html = buildPdfHtml(title, messages);

  const win = new BrowserWindow({ show: false, width: 800, height: 600 });
  try {
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    const pdfBuffer = await win.webContents.printToPDF({
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;text-align:center;font-size:8px;color:#999;font-family:sans-serif;">
        <span class="pageNumber"></span> / <span class="totalPages"></span>
      </div>`,
      pageSize: 'A4',
      margins: { top: 0.4, bottom: 0.6, left: 0.4, right: 0.4 },
    });
    fs.writeFileSync(filePath, pdfBuffer);
    return { success: true, filePath };
  } finally {
    win.destroy();
  }
}

function generateCSV(
  filePath: string,
  _title: string,
  messages: ExportMessage[],
): { success: boolean; filePath: string } {
  const header = ['Timestamp', 'Role', 'Content', 'Model', 'TokensIn', 'TokensOut', 'Cost']
    .map(csvEscape)
    .join(',');
  const rows = messages.map((m) =>
    [
      csvEscape(new Date(m.createdAt).toISOString()),
      csvEscape(m.role),
      csvEscape(m.content),
      csvEscape(m.modelId || ''),
      csvEscape(String(m.tokensInput)),
      csvEscape(String(m.tokensOutput)),
      csvEscape(m.cost.toFixed(6)),
    ].join(',')
  );

  const content = 'sep=,\n' + header + '\n' + rows.join('\n');
  const bom = Buffer.from([0xFF, 0xFE]);
  fs.writeFileSync(filePath, Buffer.concat([bom, Buffer.from(content, 'utf16le')]));
  return { success: true, filePath };
}

function generateJSON(
  filePath: string,
  title: string,
  chatId: string,
  messages: ExportMessage[],
): { success: boolean; filePath: string } {
  const data = {
    chat: {
      id: chatId,
      title,
      exportedAt: new Date().toISOString(),
    },
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
      createdAt: new Date(m.createdAt).toISOString(),
      modelId: m.modelId || null,
      tokensInput: m.tokensInput,
      tokensOutput: m.tokensOutput,
      cost: m.cost,
    })),
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { success: true, filePath };
}

function generateTXT(
  filePath: string,
  title: string,
  messages: ExportMessage[],
): { success: boolean; filePath: string } {
  const lines: string[] = [];
  lines.push(title);
  lines.push('='.repeat(title.length));
  lines.push(`Exported: ${new Date().toLocaleString()}`);
  lines.push('');

  for (const msg of messages) {
    lines.push(`[${formatTimestamp(msg.createdAt)}] ${roleLabel(msg.role).toUpperCase()}:`);
    lines.push(msg.content);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');
  return { success: true, filePath };
}

export function registerExportHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.CHAT_EXPORT,
    async (_event, request: ExportRequest) => {
      const { chat, messages, format } = request;
      const title = chat.title || 'Chat';
      const safeName = title.replace(/[<>:"/\\|?*]/g, '_').slice(0, 50);

      const filters: Record<string, Electron.FileFilter[]> = {
        pdf: [{ name: 'PDF', extensions: ['pdf'] }],
        csv: [{ name: 'CSV', extensions: ['csv'] }],
        json: [{ name: 'JSON', extensions: ['json'] }],
        txt: [{ name: 'Text', extensions: ['txt'] }],
      };

      const win = BrowserWindow.getFocusedWindow();
      const result = await dialog.showSaveDialog(win!, {
        defaultPath: `${safeName}.${format}`,
        filters: filters[format],
      });

      if (result.canceled || !result.filePath) {
        return { success: false, canceled: true };
      }

      try {
        let exportResult: { success: boolean; filePath: string };
        switch (format) {
          case 'pdf':
            exportResult = await generatePDF(result.filePath, title, messages);
            break;
          case 'csv':
            exportResult = generateCSV(result.filePath, title, messages);
            break;
          case 'json':
            exportResult = generateJSON(result.filePath, title, chat.id, messages);
            break;
          case 'txt':
            exportResult = generateTXT(result.filePath, title, messages);
            break;
          default:
            return { success: false, error: `Unknown format: ${format}` };
        }

        // Open the folder and highlight the exported file
        if (exportResult.success) {
          shell.showItemInFolder(exportResult.filePath);
        }

        return exportResult;
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },
  );
}
