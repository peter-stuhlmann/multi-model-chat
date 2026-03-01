import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';

export function registerChatHandlers(db: unknown) {
  ipcMain.handle(IPC_CHANNELS.CHAT_CREATE, async (_event, providerId: string, modelId: string, title?: string) => {
    const id = crypto.randomUUID();
    const now = Date.now();
    // TODO: Insert into chats table using drizzle once DB is wired
    return { id, title: title || null, providerId, modelId, createdAt: now, updatedAt: now };
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_LIST, async () => {
    // TODO: Query all chats from DB, order by updatedAt desc
    return [];
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_GET, async (_event, id: string) => {
    // TODO: Query chat by id from DB
    return null;
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_DELETE, async (_event, id: string) => {
    // TODO: Delete chat and associated messages from DB
    return { success: true, id };
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_UPDATE_TITLE, async (_event, id: string, title: string) => {
    // TODO: Update chat title in DB
    return { success: true, id, title };
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_SEARCH, async (_event, query: string) => {
    // TODO: Search chats by title or message content
    return [];
  });

  ipcMain.handle(IPC_CHANNELS.MESSAGE_SEND, async (_event, chatId: string, content: string, _attachmentPaths?: string[]) => {
    const id = crypto.randomUUID();
    const now = Date.now();
    // TODO: Save message to DB and trigger AI response
    return { id, chatId, role: 'user', content, createdAt: now };
  });

  ipcMain.handle(IPC_CHANNELS.MESSAGE_LIST, async (_event, chatId: string) => {
    // TODO: Query all messages for a chat from DB
    return [];
  });
}
