import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useChatStore, type Message } from '@/stores/chatStore';
import { useUIStore } from '@/stores/uiStore';

export function useChat() {
  const {
    chats,
    messages,
    isStreaming,
    streamingContent,
    setChats,
    setMessages,
    addMessage,
    setStreaming,
    appendStreamContent,
    clearStreamContent,
  } = useChatStore();

  const activeChatId = useUIStore((s) => s.activeChatId);
  const setActiveChatId = useUIStore((s) => s.setActiveChatId);

  const activeMessages = messages.filter((m) => m.chatId === activeChatId);

  const createChat = useCallback(() => {
    const chatId = uuidv4();
    const newChat = {
      id: chatId,
      title: null,
      providerId: null,
      modelId: null,
      updatedAt: Date.now(),
    };
    setChats([newChat, ...chats]);
    setActiveChatId(chatId);
    setMessages([]);
    return chatId;
  }, [chats, setChats, setActiveChatId, setMessages]);

  const sendMessage = useCallback(
    (content: string) => {
      let chatId = activeChatId;

      // Create a new chat if none is active
      if (!chatId) {
        chatId = uuidv4();
        const newChat = {
          id: chatId,
          title: content.slice(0, 50),
          providerId: null,
          modelId: null,
          updatedAt: Date.now(),
        };
        setChats([newChat, ...chats]);
        setActiveChatId(chatId);
      }

      const userMessage: Message = {
        id: uuidv4(),
        chatId,
        role: 'user',
        content,
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
      };

      addMessage(userMessage);

      // Update chat title if it's the first message
      const chat = chats.find((c) => c.id === chatId);
      if (chat && !chat.title) {
        setChats(
          chats.map((c) =>
            c.id === chatId
              ? { ...c, title: content.slice(0, 50), updatedAt: Date.now() }
              : c
          )
        );
      }

      // For now, just mark as streaming (actual AI integration will come later)
      setStreaming(true);

      // Simulate a response (placeholder until AI providers are implemented)
      setTimeout(() => {
        const assistantMessage: Message = {
          id: uuidv4(),
          chatId: chatId!,
          role: 'assistant',
          content: 'This is a placeholder response. AI providers will be integrated in a future task.',
          tokensInput: 0,
          tokensOutput: 0,
          cost: 0,
          createdAt: Date.now(),
        };
        addMessage(assistantMessage);
        setStreaming(false);
        clearStreamContent();
      }, 1000);
    },
    [activeChatId, chats, setChats, setActiveChatId, addMessage, setStreaming, clearStreamContent]
  );

  const selectChat = useCallback(
    (chatId: string) => {
      setActiveChatId(chatId);
      // In a real implementation, load messages from database
    },
    [setActiveChatId]
  );

  return {
    chats,
    activeMessages,
    activeChatId,
    isStreaming,
    streamingContent,
    createChat,
    sendMessage,
    selectChat,
    appendStreamContent,
    clearStreamContent,
  };
}
