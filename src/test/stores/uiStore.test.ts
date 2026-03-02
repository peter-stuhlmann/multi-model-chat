import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '@/stores/uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUIStore.getState().reset();
  });

  it('has sidebar open by default', () => {
    expect(useUIStore.getState().sidebarOpen).toBe(true);
  });

  it('can toggle sidebar', () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarOpen).toBe(false);
  });

  it('is not locked by default', () => {
    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('can lock and unlock', () => {
    useUIStore.getState().setLocked(true);
    expect(useUIStore.getState().isLocked).toBe(true);
    useUIStore.getState().setLocked(false);
    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('has no active chat by default', () => {
    expect(useUIStore.getState().activeChatId).toBeNull();
  });

  it('is online by default', () => {
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('can set online status', () => {
    useUIStore.getState().setOnline(false);
    expect(useUIStore.getState().isOnline).toBe(false);
    useUIStore.getState().setOnline(true);
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('resets online to true', () => {
    useUIStore.getState().setOnline(false);
    useUIStore.getState().reset();
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('has no active tag filter by default', () => {
    expect(useUIStore.getState().activeTagFilter).toBeNull();
  });

  it('can set active tag filter', () => {
    useUIStore.getState().setActiveTagFilter('work');
    expect(useUIStore.getState().activeTagFilter).toBe('work');
    useUIStore.getState().setActiveTagFilter(null);
    expect(useUIStore.getState().activeTagFilter).toBeNull();
  });

  it('can set scroll target', () => {
    useUIStore.getState().setScrollTarget('msg-1', 'search term');
    expect(useUIStore.getState().scrollToMessageId).toBe('msg-1');
    expect(useUIStore.getState().highlightTerm).toBe('search term');
  });

  it('can clear scroll target without clearing highlight', () => {
    useUIStore.getState().setScrollTarget('msg-1', 'test');
    useUIStore.getState().clearScrollTarget();
    expect(useUIStore.getState().scrollToMessageId).toBeNull();
    expect(useUIStore.getState().highlightTerm).toBe('test');
  });

  it('clears highlight when search query changes', () => {
    useUIStore.getState().setScrollTarget('msg-1', 'test');
    useUIStore.getState().setSearchQuery('');
    expect(useUIStore.getState().highlightTerm).toBeNull();
  });

  it('can toggle compare active', () => {
    useUIStore.getState().setCompareActive(true);
    expect(useUIStore.getState().compareActive).toBe(true);
    useUIStore.getState().setCompareActive(false);
    expect(useUIStore.getState().compareActive).toBe(false);
  });
});
