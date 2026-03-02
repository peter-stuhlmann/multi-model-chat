import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useToastStore } from '@/stores/toastStore';

describe('toastStore', () => {
  beforeEach(() => {
    vi.useRealTimers();
    useToastStore.setState({ toasts: [] });
  });

  it('starts with empty toasts array', () => {
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('addToast adds a toast with auto-generated id', () => {
    useToastStore.getState().addToast({ type: 'success', message: 'Done' });
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('success');
    expect(toasts[0].message).toBe('Done');
    expect(toasts[0].id).toMatch(/^toast-\d+$/);
  });

  it('addToast adds multiple toasts', () => {
    useToastStore.getState().addToast({ type: 'success', message: 'First' });
    useToastStore.getState().addToast({ type: 'error', message: 'Second' });
    useToastStore.getState().addToast({ type: 'info', message: 'Third' });
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(3);
    expect(toasts[0].message).toBe('First');
    expect(toasts[1].message).toBe('Second');
    expect(toasts[2].message).toBe('Third');
  });

  it('removeToast removes a specific toast', () => {
    useToastStore.getState().addToast({ type: 'success', message: 'Keep' });
    useToastStore.getState().addToast({ type: 'error', message: 'Remove' });
    const idToRemove = useToastStore.getState().toasts[1].id;

    useToastStore.getState().removeToast(idToRemove);

    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].message).toBe('Keep');
  });

  it('removeToast with non-existent id does nothing', () => {
    useToastStore.getState().addToast({ type: 'info', message: 'Stay' });
    useToastStore.getState().removeToast('non-existent-id');
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('auto-removes toast after duration', () => {
    vi.useFakeTimers();
    useToastStore.getState().addToast({ type: 'info', message: 'Temporary', duration: 2000 });
    expect(useToastStore.getState().toasts).toHaveLength(1);

    vi.advanceTimersByTime(1999);
    expect(useToastStore.getState().toasts).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('toast with duration=0 does NOT auto-remove', () => {
    vi.useFakeTimers();
    useToastStore.getState().addToast({ type: 'info', message: 'Permanent', duration: 0 });
    expect(useToastStore.getState().toasts).toHaveLength(1);

    vi.advanceTimersByTime(10000);
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });
});
