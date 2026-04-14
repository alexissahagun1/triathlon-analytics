'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  theme: 'light',
  toggleMode: () => {},
  toggleTheme: () => {},
  setMode: () => {},
  setTheme: () => {},
});

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>('athlete');
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const saved = localStorage.getItem('tibuai-mode') as Mode | null;
    if (saved) setMode(saved);
    const savedTheme = localStorage.getItem('tibuai-theme') as Theme | null;
    if (savedTheme) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    localStorage.setItem('tibuai-mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('tibuai-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleMode = useCallback(() => setMode(m => m === 'athlete' ? 'coach' : 'athlete'), []);
  const toggleTheme = useCallback(() => setTheme(t => t === 'dark' ? 'light' : 'dark'), []);

  return React.createElement(ModeContext.Provider, {
    value: { mode, theme, toggleMode, toggleTheme, setMode, setTheme },
  }, children);
}

export function useMode() {
  return useContext(ModeContext);
}
