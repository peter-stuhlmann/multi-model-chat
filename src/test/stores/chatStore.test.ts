import { describe, it, expect, beforeEach } from 'vitest';
import { useChatStore, Chat, Message } from '@/stores/chatStore';

const makeChat = (overrides: Partial<Chat> = {}): Chat => ({
  id: 'chat-1',
  title: 'Test Chat',
  providerId: 'provider-1',
  modelId: 'model-1',
  updatedAt: Date.now(),
  ...overrides,
});

const makeMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 'msg-1',
  chatId: 'chat-1',
  role: 'user',
  content: 'Hello',
  tokensInput: 10,
  tokensOutput: 0,
  cost: 0.001,
  createdAt: Date.now(),
  ...overrides,
});

describe('chatStore', () => {
  beforeEach(() => {
    useChatStore.getState().reset();
  });

  it('starts with empty chats and messages, isStreaming=false, streamingContent=""', () => {
    const state = useChatStore.getState();
    expect(state.chats).toEqual([]);
    expect(state.messages).toEqual([]);
    expect(state.isStreaming).toBe(false);
    expect(state.streamingContent).toBe('');
  });

  it('setChats replaces chats', () => {
    const chats = [makeChat({ id: 'a' }), makeChat({ id: 'b' })];
    useChatStore.getState().setChats(chats);
    expect(useChatStore.getState().chats).toEqual(chats);

    const newChats = [makeChat({ id: 'c' })];
    useChatStore.getState().setChats(newChats);
    expect(useChatStore.getState().chats).toEqual(newChats);
  });

  it('setMessages replaces messages', () => {
    const messages = [makeMessage({ id: 'm1' }), makeMessage({ id: 'm2' })];
    useChatStore.getState().setMessages(messages);
    expect(useChatStore.getState().messages).toEqual(messages);

    const newMessages = [makeMessage({ id: 'm3' })];
    useChatStore.getState().setMessages(newMessages);
    expect(useChatStore.getState().messages).toEqual(newMessages);
  });

  it('addMessage appends message', () => {
    const msg1 = makeMessage({ id: 'm1' });
    const msg2 = makeMessage({ id: 'm2', role: 'assistant', content: 'Hi' });

    useChatStore.getState().addMessage(msg1);
    expect(useChatStore.getState().messages).toHaveLength(1);
    expect(useChatStore.getState().messages[0]).toEqual(msg1);

    useChatStore.getState().addMessage(msg2);
    expect(useChatStore.getState().messages).toHaveLength(2);
    expect(useChatStore.getState().messages[1]).toEqual(msg2);
  });

  it('setStreaming toggles isStreaming', () => {
    useChatStore.getState().setStreaming(true);
    expect(useChatStore.getState().isStreaming).toBe(true);

    useChatStore.getState().setStreaming(false);
    expect(useChatStore.getState().isStreaming).toBe(false);
  });

  it('appendStreamContent appends to streamingContent', () => {
    useChatStore.getState().appendStreamContent('Hello');
    expect(useChatStore.getState().streamingContent).toBe('Hello');

    useChatStore.getState().appendStreamContent(' world');
    expect(useChatStore.getState().streamingContent).toBe('Hello world');
  });

  it('clearStreamContent resets to empty string', () => {
    useChatStore.getState().appendStreamContent('some content');
    expect(useChatStore.getState().streamingContent).toBe('some content');

    useChatStore.getState().clearStreamContent();
    expect(useChatStore.getState().streamingContent).toBe('');
  });

  it('reset restores all defaults', () => {
    useChatStore.getState().setChats([makeChat()]);
    useChatStore.getState().setMessages([makeMessage()]);
    useChatStore.getState().setStreaming(true);
    useChatStore.getState().appendStreamContent('streaming...');

    useChatStore.getState().reset();

    const state = useChatStore.getState();
    expect(state.chats).toEqual([]);
    expect(state.messages).toEqual([]);
    expect(state.isStreaming).toBe(false);
    expect(state.streamingContent).toBe('');
  });
});
