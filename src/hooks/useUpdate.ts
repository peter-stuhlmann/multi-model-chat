import { useEffect } from 'react';
import { useUpdateStore } from '@/stores/updateStore';
import type { UpdateStatus } from '@/types/electron';

export function useUpdate() {
  const store = useUpdateStore();

  useEffect(() => {
    if (window.electronAPI?.appGetVersion) {
      window.electronAPI.appGetVersion().then((version) => {
        useUpdateStore.getState().setCurrentVersion(version);
      });
    }

    if (!window.electronAPI?.onUpdateStatus) return;
    const unsubscribe = window.electronAPI.onUpdateStatus((status: UpdateStatus) => {
      useUpdateStore.getState().setStatus(status);
    });

    return unsubscribe;
  }, []);

  return {
    ...store,
    checkForUpdates: () => window.electronAPI?.updateCheck(),
    downloadUpdate: () => window.electronAPI?.updateDownload(),
    installUpdate: () => window.electronAPI?.updateInstall(),
  };
}
