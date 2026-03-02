import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface MessageAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  extractedText?: string;
  generated?: boolean;
}

export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  createdAt: number;
  modelId?: string;
  attachments?: MessageAttachment[];
  systemPromptTokens?: number;
}

export interface Chat {
  id: string;
  title: string | null;
  providerId: string | null;
  modelId: string | null;
  updatedAt: number;
  systemPrompt?: string | null;
  tags?: string[];
  summarizedAt?: string | null;
}

interface ChatState {
  chats: Chat[];
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  setChats: (chats: Chat[]) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setStreaming: (streaming: boolean) => void;
  appendStreamContent: (chunk: string) => void;
  clearStreamContent: () => void;
  reset: () => void;
}

const defaultState = {
  chats: [] as Chat[],
  messages: [] as Message[],
  isStreaming: false,
  streamingContent: '',
};

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      ...defaultState,
      setChats: (chats) => set({ chats }),
      setMessages: (messages) => set({ messages }),
      addMessage: (message) =>
        set((state) => ({ messages: [...state.messages, message] })),
      setStreaming: (isStreaming) => set({ isStreaming }),
      appendStreamContent: (chunk) =>
        set((state) => ({ streamingContent: state.streamingContent + chunk })),
      clearStreamContent: () => set({ streamingContent: '' }),
      reset: () => set(defaultState),
    }),
    {
      name: 'chat-store',
      partialize: (state) => ({
        chats: state.chats,
        messages: state.messages,
      }),
    }
  )
);
