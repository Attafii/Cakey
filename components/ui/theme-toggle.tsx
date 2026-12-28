'use client';

import { useEffect, useRef, useState } from 'react';
type Theme = 'light' | 'dark';
const THEME_KEY = 'cakey-ui-theme';
function storedTheme(): Theme | null {
  try {
    const p = window.localStorage.getItem(THEME_KEY);
    return p === 'light' || p === 'dark' ? p : null;
  } catch { return null; }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const explicit = useRef<Theme | null>(null);

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    explicit.current = storedTheme();
    const apply = () => {
      const next = explicit.current ?? (system.matches ? 'dark' : 'light');
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    const sync = (event: StorageEvent) => {
      if (event.key !== THEME_KEY) return;
      explicit.current = storedTheme();
      apply();
    };
    apply();
    system.addEventListener('change', apply);
    window.addEventListener('storage', sync);
    return () => {
      system.removeEventListener('change', apply);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function toggle() {
    const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    explicit.current = next;
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* Session-only fallback. */ }
  }

  return <button type="button" className="atelier-theme-toggle" aria-label="Dark mode" aria-pressed={theme === 'dark'} onClick={toggle}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {theme === 'dark' ? <path d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/> : <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19 2-2m12-10 2-2"/></>}
    </svg>
    <span>{theme === null ? 'Theme' : theme === 'dark' ? 'Dark' : 'Light'}</span>
  </button>;
}
