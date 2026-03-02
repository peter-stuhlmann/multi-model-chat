import { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useChatStore, type Message, type MessageAttachment } from '@/stores/chatStore';
import { useUIStore } from '@/stores/uiStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTokenStore } from '@/stores/tokenStore';
import { useHealthStore } from '@/stores/healthStore';
import { useToastStore } from '@/stores/toastStore';
import { formatCurrency } from '@/utils/currency';
import i18n from '@/i18n';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function filesToAttachments(files: File[]): Promise<MessageAttachment[]> {
  const attachments = await Promise.all(
    files.map(async (file) => {
      const dataUrl = await fileToDataUrl(file);
      const attachment: MessageAttachment = {
        id: uuidv4(),
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        dataUrl,
      };

      // Extract text from document attachments (non-image files)
      if (!file.type.startsWith('image/') && window.electronAPI?.fileParseDocument) {
        try {
          const result = await window.electronAPI.fileParseDocument(dataUrl, file.type, file.name);
          if (result.success && result.text) {
            attachment.extractedText = result.text;
          }
        } catch {
          // Silently skip — file will still be attached without extracted text
        }
      }

      return attachment;
    })
  );
  return attachments;
}

/** Build document context string from attachments with extracted text */
function buildDocumentContext(attachments?: MessageAttachment[]): string {
  if (!attachments) return '';
  const docs = attachments.filter((a) => a.extractedText);
  if (docs.length === 0) return '';
  return docs
    .map((a) => `<document filename="${a.filename}">\n${a.extractedText}\n</document>`)
    .join('\n\n');
}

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

  // Use refs to avoid stale closures in IPC listeners
  const activeChatIdRef = useRef(activeChatId);
  activeChatIdRef.current = activeChatId;
  const isSummarizingRef = useRef(false);
  const systemPromptTokensRef = useRef(0);
  const autoSummarizeRef = useRef<(() => void) | null>(null);
  const speakRef = useRef<((text: string) => void) | null>(null);

  const activeMessages = messages.filter((m) => m.chatId === activeChatId);

  // Set up IPC stream listeners
  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubChunk = window.electronAPI.onStreamChunk((chunk: string) => {
      if (useUIStore.getState().compareActive) return;
      appendStreamContent(chunk);
    });

    const unsubEnd = window.electronAPI.onStreamEnd((data: unknown) => {
      if (useUIStore.getState().compareActive) return;
      const { fullText, usage } = data as {
        fullText: string;
        usage: { inputTokens: number; outputTokens: number };
      };

      const chatId = activeChatIdRef.current;
      if (!chatId) return;

      // Calculate cost based on active model pricing
      const { activeProviderId, activeModelId } = useSettingsStore.getState();
      const cost = calculateCost(usage.inputTokens, usage.outputTokens, activeModelId);

      if (isSummarizingRef.current) {
        // Summarization mode: keep all messages, append summary, set summarizedAt
        isSummarizingRef.current = false;

        const chatMsgs = useChatStore.getState().messages.filter((m) => m.chatId === chatId);
        const currentChats = useChatStore.getState().chats;
        const { currency } = useSettingsStore.getState();

        // Calculate cumulative totals from ALL messages in this chat
        const totalTokens = chatMsgs.reduce((sum, m) => sum + m.tokensInput + m.tokensOutput, 0);
        const totalCost = chatMsgs.reduce((sum, m) => sum + m.cost, 0);
        const formattedTokens = totalTokens.toLocaleString('de-DE');
        const formattedCost = formatCurrency(totalCost, currency, 4);
        const header = i18n.t('chat.summaryHeader', {
          tokens: formattedTokens,
          cost: formattedCost,
          model: activeModelId,
        });

        const summaryCost = calculateCost(usage.inputTokens, usage.outputTokens, activeModelId);
        const summaryMessage: Message = {
          id: uuidv4(),
          chatId,
          role: 'system',
          content: `*${header}*\n\n${fullText}`,
          tokensInput: usage.inputTokens,
          tokensOutput: usage.outputTokens,
          cost: summaryCost,
          createdAt: Date.now(),
          modelId: activeModelId,
        };

        addMessage(summaryMessage);

        // Set summarizedAt on the chat
        useChatStore.getState().setChats(
          currentChats.map((c) =>
            c.id === chatId ? { ...c, summarizedAt: summaryMessage.id, updatedAt: Date.now() } : c
          )
        );

        setStreaming(false);
        clearStreamContent();

        // Track token usage for the summarization itself
        useTokenStore.getState().addUsage({
          providerId: activeProviderId,
          modelId: activeModelId,
          date: new Date().toISOString().split('T')[0],
          timestamp: Date.now(),
          tokensInput: usage.inputTokens,
          tokensOutput: usage.outputTokens,
          cost: summaryCost,
          type: 'text',
        });
      } else {
        // Normal mode: append assistant message
        const sysTokens = systemPromptTokensRef.current;
        const assistantMessage: Message = {
          id: uuidv4(),
          chatId,
          role: 'assistant',
          content: fullText,
          tokensInput: usage.inputTokens,
          tokensOutput: usage.outputTokens,
          cost,
          createdAt: Date.now(),
          modelId: activeModelId,
          ...(sysTokens > 0 ? { systemPromptTokens: sysTokens } : {}),
        };

        addMessage(assistantMessage);
        setStreaming(false);
        clearStreamContent();

        // Track token usage
        useTokenStore.getState().addUsage({
          providerId: activeProviderId,
          modelId: activeModelId,
          date: new Date().toISOString().split('T')[0],
          timestamp: Date.now(),
          tokensInput: usage.inputTokens,
          tokensOutput: usage.outputTokens,
          cost,
          type: 'text',
        });

        // Auto-summarize check
        const { autoSummarize, activeContextWindow } = useSettingsStore.getState();
        if (autoSummarize && activeContextWindow && !isSummarizingRef.current) {
          const usedTokens = usage.inputTokens + usage.outputTokens;
          const threshold = activeContextWindow * 0.8;
          if (usedTokens >= threshold) {
            setTimeout(() => {
              if (
                activeChatIdRef.current === chatId &&
                !useChatStore.getState().isStreaming
              ) {
                autoSummarizeRef.current?.();
              }
            }, 500);
          }
        }

        // Auto-read-aloud
        const { autoReadAloud } = useSettingsStore.getState();
        if (autoReadAloud && !isSummarizingRef.current && speakRef.current) {
          speakRef.current(fullText);
        }
      }
    });

    const unsubError = window.electronAPI.onStreamError((error: string) => {
      if (useUIStore.getState().compareActive) return;
      const chatId = activeChatIdRef.current;
      if (!chatId) return;

      const { activeModelId: errorModelId } = useSettingsStore.getState();
      const errorMessage: Message = {
        id: uuidv4(),
        chatId,
        role: 'assistant',
        content: `**Error:** ${error}`,
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        modelId: errorModelId,
      };

      addMessage(errorMessage);
      setStreaming(false);
      clearStreamContent();
    });

    return () => {
      unsubChunk();
      unsubEnd();
      unsubError();
    };
  }, [addMessage, appendStreamContent, clearStreamContent, setStreaming]);

  const createChat = useCallback(() => {
    // If the active chat has no messages yet, just keep it — don't create another empty one
    if (activeChatId) {
      const activeMsgs = useChatStore.getState().messages.filter((m) => m.chatId === activeChatId);
      if (activeMsgs.length === 0) {
        return activeChatId;
      }
    }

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
    return chatId;
  }, [activeChatId, chats, setChats, setActiveChatId]);

  const forkChat = useCallback(
    (messageId: string) => {
      const chatId = activeChatIdRef.current;
      if (!chatId) return;

      const allMsgs = useChatStore.getState().messages.filter((m) => m.chatId === chatId);
      const msgIndex = allMsgs.findIndex((m) => m.id === messageId);
      if (msgIndex < 0) return;

      // Copy messages up to and including the forked message
      const forkedMessages = allMsgs.slice(0, msgIndex + 1);
      const sourceChat = chats.find((c) => c.id === chatId);

      const newChatId = uuidv4();

      // Clone messages with new IDs pointing to the new chat
      const clonedMessages: Message[] = forkedMessages.map((m) => ({
        ...m,
        id: uuidv4(),
        chatId: newChatId,
      }));

      // Map summarizedAt to the cloned message ID if it falls within the forked range
      let newSummarizedAt: string | null = null;
      if (sourceChat?.summarizedAt) {
        const origIdx = forkedMessages.findIndex((m) => m.id === sourceChat.summarizedAt);
        if (origIdx >= 0) newSummarizedAt = clonedMessages[origIdx].id;
      }

      const newChat = {
        id: newChatId,
        title: sourceChat?.title ? `${sourceChat.title} (fork)` : null,
        providerId: sourceChat?.providerId || null,
        modelId: sourceChat?.modelId || null,
        updatedAt: Date.now(),
        systemPrompt: sourceChat?.systemPrompt,
        tags: sourceChat?.tags,
        summarizedAt: newSummarizedAt,
      };

      setChats([newChat, ...chats]);
      const currentMessages = useChatStore.getState().messages;
      useChatStore.getState().setMessages([...currentMessages, ...clonedMessages]);
      setActiveChatId(newChatId);
    },
    [chats, setChats, setActiveChatId]
  );

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const generateImage = useCallback(async (prompt: string, provider: string) => {
    let chatId = activeChatId;

    // Create a new chat if none is active
    if (!chatId) {
      chatId = uuidv4();
      const newChat = {
        id: chatId,
        title: null,
        providerId: null,
        modelId: null,
        updatedAt: Date.now(),
      };
      setChats([newChat, ...chats]);
      setActiveChatId(chatId);
    }

    if (isGeneratingImage) return;
    setIsGeneratingImage(true);

    // Add user message with prompt
    const userMsg: Message = {
      id: uuidv4(),
      chatId,
      role: 'user',
      content: `/image ${prompt}`,
      tokensInput: 0,
      tokensOutput: 0,
      cost: 0,
      createdAt: Date.now(),
    };
    addMessage(userMsg);

    try {
      const result = await window.electronAPI?.imageGenerate({ prompt, provider });
      if (!result?.success) throw new Error(result?.error || 'Image generation failed');

      const attachment: MessageAttachment = {
        id: uuidv4(),
        filename: `image-${Date.now()}.png`,
        mimeType: 'image/png',
        size: Math.round((result.image?.length || 0) * 0.75),
        dataUrl: result.image!,
        generated: true,
      };

      const assistantMsg: Message = {
        id: uuidv4(),
        chatId,
        role: 'assistant',
        content: '',
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments: [attachment],
      };
      addMessage(assistantMsg);

      // Track image generation usage
      useTokenStore.getState().addUsage({
        providerId: provider,
        modelId: 'image-gen',
        date: new Date().toISOString().split('T')[0],
        timestamp: Date.now(),
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        type: 'image',
      });
    } catch (err) {
      const { addToast } = useToastStore.getState();
      addToast({
        type: 'error',
        message: err instanceof Error ? err.message : i18n.t('chat.imageGenError'),
      });
    } finally {
      setIsGeneratingImage(false);
    }
  }, [activeChatId, isGeneratingImage, chats, setChats, setActiveChatId, addMessage]);

  const sendMessage = useCallback(
    async (content: string, files?: File[]) => {
      // Detect /image slash command
      if (content.startsWith('/image ')) {
        const prompt = content.slice(7).trim();
        if (prompt) {
          const imageProvider = useSettingsStore.getState().imageProvider || 'openai';
          generateImage(prompt, imageProvider);
        }
        return;
      }

      let chatId = activeChatId;

      // Create a new chat if none is active
      const { autoTitle } = useSettingsStore.getState();
      if (!chatId) {
        chatId = uuidv4();
        const newChat = {
          id: chatId,
          title: autoTitle ? content.slice(0, 50) : null,
          providerId: null,
          modelId: null,
          updatedAt: Date.now(),
        };
        setChats([newChat, ...chats]);
        setActiveChatId(chatId);
      }

      // Convert files to storable attachments
      const attachments = files?.length ? await filesToAttachments(files) : undefined;

      const userMessage: Message = {
        id: uuidv4(),
        chatId,
        role: 'user',
        content,
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments,
      };

      addMessage(userMessage);

      // Update chat title if it's the first message (only if autoTitle enabled)
      if (autoTitle) {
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
      }

      setStreaming(true);
      clearStreamContent();

      // Build message history for the API (include image attachments)
      const allMessages = useChatStore.getState().messages.filter((m) => m.chatId === chatId);

      // If summarized, only send messages from summarizedAt onward
      const chatObj = useChatStore.getState().chats.find((c) => c.id === chatId);
      let relevantMessages = allMessages;
      if (chatObj?.summarizedAt) {
        const idx = allMessages.findIndex((m) => m.id === chatObj.summarizedAt);
        if (idx >= 0) relevantMessages = allMessages.slice(idx);
      }

      // Prepend system prompt (per-chat overrides global)
      const { globalSystemPrompt } = useSettingsStore.getState();
      const systemPrompt = chatObj?.systemPrompt || globalSystemPrompt;
      const systemPrefix: { role: 'system'; content: string }[] = systemPrompt
        ? [{ role: 'system', content: systemPrompt }]
        : [];
      systemPromptTokensRef.current = systemPrompt ? Math.ceil(systemPrompt.length / 4) : 0;

      const apiMessages = [...systemPrefix, ...relevantMessages.map((m) => {
        const msg: { role: 'user' | 'assistant' | 'system'; content: string; attachments?: { mimeType: string; dataUrl: string; filename?: string }[] } = {
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        };

        // Append extracted document text to the message content
        const docContext = buildDocumentContext(m.attachments);
        if (docContext) {
          msg.content = `${m.content}\n\n${docContext}`;
        }

        const imageAttachments = m.attachments?.filter((a) => a.mimeType.startsWith('image/'));
        if (imageAttachments && imageAttachments.length > 0) {
          msg.attachments = imageAttachments.map((a) => ({
            mimeType: a.mimeType,
            dataUrl: a.dataUrl,
            filename: a.filename,
          }));
        }
        return msg;
      })];

      // Use IPC to stream through the main process
      if (window.electronAPI?.messageStream) {
        const { activeProviderId, activeModelId } = useSettingsStore.getState();

        // Fire-and-forget health check for the active provider (updates dots in background)
        useHealthStore.getState().checkProvider(activeProviderId);

        try {
          await window.electronAPI.messageStream(activeProviderId, activeModelId, apiMessages);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          addMessage({
            id: uuidv4(),
            chatId: chatId!,
            role: 'assistant',
            content: `**Error:** ${errMsg}`,
            tokensInput: 0,
            tokensOutput: 0,
            cost: 0,
            createdAt: Date.now(),
            modelId: activeModelId,
          });
          setStreaming(false);
        }
      } else {
        // Fallback for development without Electron (web mode / tests)
        setTimeout(() => {
          const assistantMessage: Message = {
            id: uuidv4(),
            chatId: chatId!,
            role: 'assistant',
            content: 'AI providers are only available in the Electron app. Please configure your API keys in Settings.',
            tokensInput: 0,
            tokensOutput: 0,
            cost: 0,
            createdAt: Date.now(),
          };
          addMessage(assistantMessage);
          setStreaming(false);
          clearStreamContent();
        }, 500);
      }
    },
    [activeChatId, chats, setChats, setActiveChatId, addMessage, setStreaming, clearStreamContent, generateImage]
  );

  const abortStream = useCallback(() => {
    if (window.electronAPI?.messageStreamAbort) {
      window.electronAPI.messageStreamAbort();
    }

    // Read partial text before clearing
    const partialText = useChatStore.getState().streamingContent;
    const chatId = activeChatIdRef.current;

    // Clear streaming FIRST to avoid duplicate render
    setStreaming(false);
    clearStreamContent();

    // Then save whatever was streamed so far as a message
    if (chatId && partialText.trim()) {
      const { activeProviderId, activeModelId } = useSettingsStore.getState();
      // Estimate input tokens from all messages sent in this chat
      const chatMessages = useChatStore.getState().messages.filter((m) => m.chatId === chatId);
      const inputText = chatMessages.map((m) => m.content).join(' ');
      const estimatedInput = Math.ceil(inputText.length / 4);
      const estimatedOutput = Math.ceil(partialText.length / 4);
      const cost = calculateCost(estimatedInput, estimatedOutput, activeModelId);

      const sysTokens = systemPromptTokensRef.current;
      addMessage({
        id: uuidv4(),
        chatId,
        role: 'assistant',
        content: partialText + '\n\n*[abgebrochen]*',
        tokensInput: estimatedInput,
        tokensOutput: estimatedOutput,
        cost,
        createdAt: Date.now(),
        modelId: activeModelId,
        ...(sysTokens > 0 ? { systemPromptTokens: sysTokens } : {}),
      });

      useTokenStore.getState().addUsage({
        providerId: activeProviderId,
        modelId: activeModelId,
        date: new Date().toISOString().split('T')[0],
        timestamp: Date.now(),
        tokensInput: estimatedInput,
        tokensOutput: estimatedOutput,
        cost,
        type: 'text',
      });
    }
  }, [addMessage, setStreaming, clearStreamContent]);

  const selectChat = useCallback(
    (chatId: string) => {
      setActiveChatId(chatId);
    },
    [setActiveChatId]
  );

  const setChatSystemPrompt = useCallback(
    (chatId: string, systemPrompt: string | null) => {
      setChats(
        chats.map((c) =>
          c.id === chatId ? { ...c, systemPrompt, updatedAt: Date.now() } : c
        )
      );
    },
    [chats, setChats]
  );

  const addTag = useCallback(
    (chatId: string, tag: string) => {
      setChats(
        chats.map((c) => {
          if (c.id !== chatId) return c;
          const tags = c.tags || [];
          if (tags.includes(tag)) return c;
          return { ...c, tags: [...tags, tag] };
        })
      );
    },
    [chats, setChats]
  );

  const removeTag = useCallback(
    (chatId: string, tag: string) => {
      setChats(
        chats.map((c) => {
          if (c.id !== chatId) return c;
          return { ...c, tags: (c.tags || []).filter((t) => t !== tag) };
        })
      );
    },
    [chats, setChats]
  );

  const renameChat = useCallback(
    (chatId: string, title: string) => {
      setChats(
        chats.map((c) =>
          c.id === chatId ? { ...c, title, updatedAt: Date.now() } : c
        )
      );
    },
    [chats, setChats]
  );

  const deleteChat = useCallback(
    (chatId: string) => {
      const remaining = chats.filter((c) => c.id !== chatId);
      setChats(remaining);
      // Remove all messages belonging to this chat
      const remainingMessages = useChatStore.getState().messages.filter((m) => m.chatId !== chatId);
      setMessages(remainingMessages);
      // If the deleted chat was active, switch to the next one or clear
      if (activeChatId === chatId) {
        setActiveChatId(remaining.length > 0 ? remaining[0].id : null);
      }
    },
    [chats, activeChatId, setChats, setMessages, setActiveChatId]
  );

  const summarizeContext = useCallback(async () => {
    const chatId = activeChatId;
    if (!chatId) return;

    const allMessages = useChatStore.getState().messages.filter((m) => m.chatId === chatId);
    if (allMessages.length === 0) return;

    // Only summarize the active context (from summarizedAt onward, or all if no prior summary)
    const chat = useChatStore.getState().chats.find((c) => c.id === chatId);
    let messagesToSummarize = allMessages;
    if (chat?.summarizedAt) {
      const idx = allMessages.findIndex((m) => m.id === chat.summarizedAt);
      if (idx >= 0) messagesToSummarize = allMessages.slice(idx);
    }

    if (messagesToSummarize.length < 2) return;

    // Build the conversation for the API
    const apiMessages: { role: 'user' | 'assistant' | 'system'; content: string }[] = [
      {
        role: 'system' as const,
        content: 'Summarize this entire conversation concisely. Preserve: key decisions, code snippets, technical details, and all important context. This summary will replace the full history as context for continuing the conversation. Write only the summary, no preamble.',
      },
      ...messagesToSummarize.map((m) => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
      })),
    ];

    isSummarizingRef.current = true;
    setStreaming(true);
    clearStreamContent();

    if (window.electronAPI?.messageStream) {
      const { activeProviderId, activeModelId } = useSettingsStore.getState();
      try {
        await window.electronAPI.messageStream(activeProviderId, activeModelId, apiMessages);
      } catch (error) {
        isSummarizingRef.current = false;
        const errMsg = error instanceof Error ? error.message : String(error);
        addMessage({
          id: uuidv4(),
          chatId,
          role: 'assistant',
          content: `**Error summarizing:** ${errMsg}`,
          tokensInput: 0,
          tokensOutput: 0,
          cost: 0,
          createdAt: Date.now(),
          modelId: activeModelId,
        });
        setStreaming(false);
      }
    }
  }, [activeChatId, addMessage, setStreaming, clearStreamContent]);

  // Keep autoSummarizeRef in sync to avoid stale closures in IPC listeners
  useEffect(() => {
    autoSummarizeRef.current = summarizeContext;
  }, [summarizeContext]);

  const setSpeakRef = useCallback((fn: ((text: string) => void) | null) => {
    speakRef.current = fn;
  }, []);

  const [isExporting, setIsExporting] = useState(false);

  const exportChat = useCallback(
    async (format: 'pdf' | 'csv' | 'json' | 'txt') => {
      const chatId = activeChatId;
      if (!chatId || !window.electronAPI?.chatExport) return;

      const chat = chats.find((c) => c.id === chatId);
      const allMessages = useChatStore.getState().messages.filter((m) => m.chatId === chatId);
      if (allMessages.length === 0) return;

      setIsExporting(true);
      const { addToast } = useToastStore.getState();

      try {
        const result = await window.electronAPI.chatExport({
          chat: { id: chatId, title: chat?.title || null },
          messages: allMessages.map((m) => ({
            role: m.role,
            content: m.content,
            createdAt: m.createdAt,
            modelId: m.modelId,
            tokensInput: m.tokensInput,
            tokensOutput: m.tokensOutput,
            cost: m.cost,
          })),
          format,
        });

        if (result?.canceled) {
          // User cancelled the save dialog — no toast needed
        } else if (result?.success) {
          addToast({ type: 'success', message: i18n.t('chat.exportSuccess') });
        } else {
          addToast({ type: 'error', message: (result as { error?: string })?.error || i18n.t('chat.exportError') });
        }
      } catch (err) {
        addToast({
          type: 'error',
          message: err instanceof Error ? err.message : i18n.t('chat.exportError'),
        });
      } finally {
        setIsExporting(false);
      }
    },
    [activeChatId, chats],
  );

  return {
    chats,
    activeMessages,
    activeChatId,
    isStreaming,
    streamingContent,
    createChat,
    forkChat,
    sendMessage,
    selectChat,
    renameChat,
    setChatSystemPrompt,
    addTag,
    removeTag,
    deleteChat,
    abortStream,
    summarizeContext,
    exportChat,
    isExporting,
    appendStreamContent,
    clearStreamContent,
    setSpeakRef,
    isGeneratingImage,
    generateImage,
  };
}

/** Calculate cost in USD based on model pricing (prices are per 1M tokens) */
function calculateCost(inputTokens: number, outputTokens: number, modelId: string): number {
  const pricing: Record<string, { input: number; output: number }> = {
    'gpt-4o': { input: 2.5, output: 10.0 },
    'gpt-4-turbo': { input: 10.0, output: 30.0 },
    'gpt-3.5-turbo': { input: 0.5, output: 1.5 },
    'claude-opus-4-6': { input: 15.0, output: 75.0 },
    'claude-sonnet-4-6': { input: 3.0, output: 15.0 },
    'claude-haiku-4-5-20251001': { input: 0.8, output: 4.0 },
    'gemini-2.0-flash': { input: 0.075, output: 0.3 },
    'gemini-1.5-pro': { input: 1.25, output: 5.0 },
    'llama-3.3-70b-versatile': { input: 0.59, output: 0.79 },
    'llama-3.1-8b-instant': { input: 0.05, output: 0.08 },
  };

  const prices = pricing[modelId] || { input: 1.0, output: 2.0 };
  return (inputTokens * prices.input + outputTokens * prices.output) / 1_000_000;
}
