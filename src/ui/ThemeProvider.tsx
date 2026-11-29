import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StatusBar } from 'react-native';
import { getPreference, setPreference } from '../db/goals';
import { getTheme, type AppTheme, type ThemeMode } from './theme';

type ThemeState = { mode: ThemeMode; theme: AppTheme; setMode: (mode: ThemeMode) => Promise<void>; reloadMode: () => Promise<void> };
const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, updateMode] = useState<ThemeMode>('dark');
  useEffect(() => {
    let active = true;
    void getPreference('theme_mode').then(value => {
      if (active && (value === 'dark' || value === 'light')) updateMode(value);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const setMode = useCallback(async (next: ThemeMode) => {
    await setPreference('theme_mode', next);
    updateMode(next);
  }, []);
  const reloadMode = useCallback(async () => {
    const saved = await getPreference('theme_mode');
    updateMode(saved === 'light' ? 'light' : 'dark');
  }, []);
  const theme = useMemo(() => getTheme(mode), [mode]);
  return <ThemeContext.Provider value={{ mode, theme, setMode, reloadMode }}>
    <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
    {children}
  </ThemeContext.Provider>;
}
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('ThemeProvider is missing');
  return context;
}
export function useThemedStyles<T>(factory: (theme: AppTheme) => T) {
  const { theme } = useTheme();
  return { theme, styles: useMemo(() => factory(theme), [factory, theme]) };
}
