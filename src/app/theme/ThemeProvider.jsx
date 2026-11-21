import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ThemeContext } from './ThemeContext.js';

const STORAGE_KEY = 'parcelsetus-theme';
const AUTO_LIGHT_START = 7;
const AUTO_DARK_START = 19;

function readPreference() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return ['light', 'dark', 'auto'].includes(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

function themeForPreference(preference, date) {
  if (preference !== 'auto') return preference;
  const hour = date.getHours();
  return hour >= AUTO_LIGHT_START && hour < AUTO_DARK_START ? 'light' : 'dark';
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readPreference);
  const [now, setNow] = useState(() => new Date());
  const theme = themeForPreference(preference, now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const chooseTheme = value => {
    if (!['light', 'dark', 'auto'].includes(value)) return;
    setPreference(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // The active preference still applies for this tab if storage is unavailable.
    }
  };

  const contextValue = useMemo(
    () => ({ preference, theme, setPreference: chooseTheme }),
    [preference, theme],
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}
