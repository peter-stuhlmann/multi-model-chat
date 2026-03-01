import { useState, useEffect, useCallback, useRef } from 'react';

export interface SearchResult {
  chatId: string;
  chatTitle: string;
  messageContent: string;
  highlight: string;
}

export interface UseSearchReturn {
  query: string;
  setQuery: (query: string) => void;
  results: SearchResult[];
  isSearching: boolean;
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
        setResults(
          apiResults.map((r) => ({
            chatId: r.chatId,
            chatTitle: r.chatTitle,
            messageContent: r.content,
            highlight: r.highlight,
          }))
        );
      }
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
