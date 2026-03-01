import { useCallback, useMemo } from 'react';
import { useSettingsStore } from '@/stores/settingsStore';
import { lightTheme, darkTheme, type AppTheme } from '@/styles/theme';

export function useTheme() {
  const themeMode = useSettingsStore((s) => s.theme);
  const setThemeMode = useSettingsStore((s) => s.setTheme);

  const resolvedTheme = useMemo((): 'light' | 'dark' => {
    if (themeMode === 'system') {
      if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
      return 'light';
    }
    return themeMode;
  }, [themeMode]);

  const theme: AppTheme = resolvedTheme === 'dark' ? darkTheme : lightTheme;

  const toggleTheme = useCallback(() => {
    setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setThemeMode]);

  return { theme, resolvedTheme, themeMode, setThemeMode, toggleTheme };
}
