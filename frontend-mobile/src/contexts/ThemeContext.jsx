import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

const ThemeContext = createContext({});

export const DARK = {
  bg: '#0F1117', surface: '#1A1D27',
  text: '#E8EAF0', muted: '#6B7280',
  border: 'rgba(255,255,255,0.07)',
  card: '#1A1D27', input: '#0F1117',
  statusBar: 'light',
};

export const LIGHT = {
  bg: '#F0F2F5', surface: '#FFFFFF',
  text: '#1C1E26', muted: '#7A8299',
  border: 'rgba(0,0,0,0.08)',
  card: '#FFFFFF', input: '#F5F6FA',
  statusBar: 'dark',
};

export const ACCENT = {
  primary: '#00BFA5', primaryDark: '#009688',
  success: '#2ED573', danger: '#FF6B6B',
  warning: '#FFC107', purple: '#8B5CF6',
};

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // SecureStore funciona com Expo Go, AsyncStorage não
    SecureStore.getItemAsync('tacash_theme').then(saved => {
      if (saved === 'light') setIsDark(false);
      else setIsDark(true);
    }).catch(() => {}); // silencioso se falhar
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    SecureStore.setItemAsync('tacash_theme', next ? 'dark' : 'light').catch(() => {});
  }

  const colors = { ...(isDark ? DARK : LIGHT), ...ACCENT };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
