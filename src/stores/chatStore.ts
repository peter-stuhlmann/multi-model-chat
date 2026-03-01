import { create } from 'zustand';

export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  createdAt: number;
}

export interface Chat {
  id: string;
  title: string | null;
  providerId: string | null;
  modelId: string | null;
  updatedAt: number;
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

export const useChatStore = create<ChatState>((set) => ({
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
}));
