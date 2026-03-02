import { useState, useEffect, useCallback, useRef } from 'react';
import { useChatStore } from '@/stores/chatStore';

export interface SearchResult {
  chatId: string;
  chatTitle: string;
  messageId?: string;
  messageContent: string;
  highlight: string;
}

export interface UseSearchReturn {
  query: string;
  setQuery: (query: string) => void;
  results: SearchResult[];
  isSearching: boolean;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildHighlight(content: string, query: string): string {
  const escaped = escapeHtml(content);
  const escapedQuery = escapeHtml(query);
  const regex = new RegExp(`(${escapedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return escaped.replace(regex, '<mark>$1</mark>');
}

function buildSnippet(content: string, query: string, contextChars = 60): string {
  const lower = content.toLowerCase();
  const idx = lower.indexOf(query.toLowerCase());
  if (idx === -1) return buildHighlight(content.slice(0, contextChars * 2), query);

  const start = Math.max(0, idx - contextChars);
  const end = Math.min(content.length, idx + query.length + contextChars);
  const snippet = (start > 0 ? '...' : '') + content.slice(start, end) + (end < content.length ? '...' : '');
  return buildHighlight(snippet, query);
}

export function useSearch(): UseSearchReturn {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      // Use IPC when available in Electron environment
      if (typeof window !== 'undefined' && window.electronAPI?.chatSearch) {
        const apiResults = await window.electronAPI.chatSearch(q);
        if (apiResults && apiResults.length > 0) {
          setResults(
            apiResults.map((r) => ({
              chatId: r.chatId,
              chatTitle: r.chatTitle,
              messageId: (r as unknown as Record<string, unknown>).messageId as string | undefined,
              messageContent: r.content,
              highlight: r.highlight,
            }))
          );
          return;
        }
      }

      // In-memory fallback: search through store messages
      const { chats, messages } = useChatStore.getState();
      const lowerQ = q.toLowerCase();
      const found: SearchResult[] = [];
      const seen = new Set<string>();

      // Search chat titles first
      for (const chat of chats) {
        if ((chat.title || '').toLowerCase().includes(lowerQ)) {
          const key = `title-${chat.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            found.push({
              chatId: chat.id,
              chatTitle: chat.title || 'New Chat',
              messageContent: chat.title || '',
              highlight: buildHighlight(chat.title || 'New Chat', q),
            });
          }
        }
      }

      // Search message content
      for (const msg of messages) {
        if (msg.content.toLowerCase().includes(lowerQ)) {
          const key = `msg-${msg.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            const chat = chats.find((c) => c.id === msg.chatId);
            found.push({
              chatId: msg.chatId,
              chatTitle: chat?.title || 'New Chat',
              messageId: msg.id,
              messageContent: msg.content,
              highlight: buildSnippet(msg.content, q),
            });
          }
        }
      }

      setResults(found);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      search(query);
    }, 300);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [query, search]);

  return { query, setQuery, results, isSearching };
}
