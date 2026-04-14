'use client';

import { createContext, useContext, useState, useEffect, useCallback, startTransition } from 'react';
import React from 'react';

type Mode = 'athlete' | 'coach';
type Theme = 'dark' | 'light';

interface ModeContextValue {
  mode: Mode;
  theme: Theme;
  toggleMode: () => void;
  toggleTheme: () => void;
  setMode: (m: Mode) => void;
  setTheme: (t: Theme) => void;
}

const ModeContext = createContext<ModeContextValue>({
  mode: 'athlete',
  theme: 'dark',
  toggleMode: () => {},
  toggleTheme: () => {},
  setMode: () => {},
  setTheme: () => {},
});

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<Mode>('athlete');
  const [theme, setThemeState] = useState<Theme>('dark');

  useEffect(() => {
    const saved = localStorage.getItem('tibuai-mode') as Mode | null;
    if (saved) setModeState(saved);
    const savedTheme = localStorage.getItem('tibuai-theme') as Theme | null;
    if (savedTheme) setThemeState(savedTheme);
  }, []);

  useEffect(() => {
    localStorage.setItem('tibuai-mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('tibuai-theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  const setMode = useCallback((m: Mode) => {
    startTransition(() => setModeState(m));
  }, []);

  const setTheme = useCallback((t: Theme) => {
    startTransition(() => setThemeState(t));
  }, []);

  const toggleMode = useCallback(() => {
    startTransition(() => setModeState(m => m === 'athlete' ? 'coach' : 'athlete'));
  }, []);

  const toggleTheme = useCallback(() => {
    startTransition(() => setThemeState(t => t === 'dark' ? 'light' : 'dark'));
  }, []);

  return React.createElement(ModeContext.Provider, {
    value: { mode, theme, toggleMode, toggleTheme, setMode, setTheme },
  }, children);
}

export function useMode() {
  return useContext(ModeContext);
}
