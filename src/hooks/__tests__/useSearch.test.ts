import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSearch } from '../useSearch';
import { useChatStore } from '@/stores/chatStore';

describe('useSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useChatStore.getState().reset();
    delete (window as any).electronAPI;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns initial state', () => {
    const { result } = renderHook(() => useSearch());

    expect(result.current.query).toBe('');
    expect(result.current.results).toEqual([]);
    expect(result.current.isSearching).toBe(false);
  });

  it('setQuery updates query', () => {
    const { result } = renderHook(() => useSearch());

    act(() => {
      result.current.setQuery('hello');
    });

    expect(result.current.query).toBe('hello');
  });

  it('query shorter than 2 chars returns empty results', async () => {
    useChatStore.getState().setChats([
      { id: 'c1', title: 'A chat', providerId: null, modelId: null, updatedAt: Date.now() },
    ]);
    useChatStore.getState().setMessages([
      {
        id: 'm1', chatId: 'c1', role: 'user', content: 'A short message',
        tokensInput: 0, tokensOutput: 0, cost: 0, createdAt: Date.now(),
      },
    ]);

    const { result } = renderHook(() => useSearch());

    act(() => {
      result.current.setQuery('A');
    });

    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(result.current.results).toEqual([]);
  });

  it('finds messages matching query in chatStore', async () => {
    useChatStore.getState().setChats([
      { id: 'c1', title: 'General', providerId: null, modelId: null, updatedAt: Date.now() },
      { id: 'c2', title: 'Random', providerId: null, modelId: null, updatedAt: Date.now() },
    ]);
    useChatStore.getState().setMessages([
      {
        id: 'm1', chatId: 'c1', role: 'user', content: 'The quick brown fox jumps over the lazy dog',
        tokensInput: 0, tokensOutput: 0, cost: 0, createdAt: Date.now(),
      },
      {
        id: 'm2', chatId: 'c2', role: 'assistant', content: 'Hello world',
        tokensInput: 0, tokensOutput: 0, cost: 0, createdAt: Date.now(),
      },
    ]);

    const { result } = renderHook(() => useSearch());

    act(() => {
      result.current.setQuery('quick brown');
    });

    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(result.current.isSearching).toBe(false);
    expect(result.current.results.length).toBeGreaterThanOrEqual(1);

    const messageResult = result.current.results.find((r) => r.messageId === 'm1');
    expect(messageResult).toBeDefined();
    expect(messageResult!.chatId).toBe('c1');
    expect(messageResult!.chatTitle).toBe('General');
    expect(messageResult!.highlight).toContain('<mark>');
  });

  it('finds chat titles matching query', async () => {
    useChatStore.getState().setChats([
      { id: 'c1', title: 'Project Alpha', providerId: null, modelId: null, updatedAt: Date.now() },
      { id: 'c2', title: 'Project Beta', providerId: null, modelId: null, updatedAt: Date.now() },
      { id: 'c3', title: 'Unrelated Chat', providerId: null, modelId: null, updatedAt: Date.now() },
    ]);
    useChatStore.getState().setMessages([]);

    const { result } = renderHook(() => useSearch());

    act(() => {
      result.current.setQuery('Project');
    });

    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(result.current.isSearching).toBe(false);
    expect(result.current.results.length).toBe(2);

    const titles = result.current.results.map((r) => r.chatTitle);
    expect(titles).toContain('Project Alpha');
    expect(titles).toContain('Project Beta');

    for (const r of result.current.results) {
      expect(r.highlight).toContain('<mark>');
      expect(r.messageId).toBeUndefined();
    }
  });
});
