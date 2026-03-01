import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';

interface UsageQuery {
  providerId?: string;
  modelId?: string;
  startDate?: string;
  endDate?: string;
}

export function registerTokenHandlers(db: unknown) {
  ipcMain.handle(IPC_CHANNELS.TOKEN_USAGE_GET, async (_event, params: UsageQuery) => {
    // TODO: Query token usage from DB with optional filters
    // Filter by providerId, modelId, date range
    return [];
  });

  ipcMain.handle(IPC_CHANNELS.TOKEN_BUDGET_GET, async (_event, providerId: string) => {
    // TODO: Get budget settings for a provider from DB
    return {
      providerId,
      monthlyLimit: 0,
      warningThreshold: 0.8,
      currentUsage: 0,
    };
  });

  ipcMain.handle(IPC_CHANNELS.TOKEN_BUDGET_SET, async (_event, providerId: string, limit: number, warning?: number) => {
    // TODO: Save budget settings to DB
    return {
      success: true,
      providerId,
      monthlyLimit: limit,
      warningThreshold: warning ?? 0.8,
    };
  });

  ipcMain.handle(IPC_CHANNELS.TOKEN_EXPORT_CSV, async () => {
    // TODO: Generate CSV from token usage data and save via dialog
    // Would use dialog.showSaveDialog() to let user choose location
    return { success: true, path: null };
  });
}
