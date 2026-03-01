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
});
