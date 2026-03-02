import { useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';

/**
 * Monitors internet connectivity via browser events + periodic ping.
 * Sets `isOnline` in uiStore. Call once in a top-level component.
 */
export function useConnectivity(): void {
  useEffect(() => {
    const setOnline = useUIStore.getState().setOnline;

    // Browser online/offline events (instant detection)
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Set initial state from browser
    setOnline(navigator.onLine);

    // Periodic ping for more reliable detection (every 30s)
    const checkConnectivity = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        await fetch('https://dns.google/resolve?name=example.com', {
          mode: 'no-cors',
          signal: controller.signal,
        });
        clearTimeout(timeout);
        setOnline(true);
      } catch {
        // Fetch failed — fall back to browser's own online detection
        setOnline(navigator.onLine);
      }
    };

    const interval = setInterval(checkConnectivity, 30_000);
    checkConnectivity();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(interval);
    };
  }, []);
}
