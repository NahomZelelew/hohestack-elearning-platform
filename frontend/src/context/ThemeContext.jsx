import {
  createContext, useCallback, useContext, useEffect,
  useLayoutEffect, useMemo, useState,
} from 'react';

const STORAGE_KEY = 'hohestack-theme';
const LIGHT_QUERY = '(prefers-color-scheme: light)';
const THEME_COLORS = { dark: '#0b0b0c', light: '#f7f8f4' };

const isTheme = (value) => value === 'light' || value === 'dark';

function readStoredTheme() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null; // storage blocked (privacy mode, sandbox)
  }
}

function readSystemTheme() {
  try {
    return window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStoredTheme() ?? readSystemTheme());

  const setTheme = useCallback((next) => {
    if (!isTheme(next)) return;
    setThemeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLORS[theme]);
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.(LIGHT_QUERY);
    const onSystemChange = (event) => {
      if (!readStoredTheme()) setThemeState(event.matches ? 'light' : 'dark');
    };
    
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      setThemeState(readStoredTheme() ?? readSystemTheme());
    };
    media?.addEventListener?.('change', onSystemChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media?.removeEventListener?.('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme, setTheme }), [theme, toggleTheme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
