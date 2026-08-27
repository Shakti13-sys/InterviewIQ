import { create } from 'zustand';

type Theme = 'petroleum';

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

const THEME_KEY = 'interviewiq-theme';

function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = 'dark';
}

if (typeof window !== 'undefined') {
  localStorage.setItem(THEME_KEY, 'petroleum');
  applyTheme('petroleum');
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'petroleum',
  setTheme: (t) => { applyTheme(t); localStorage.setItem(THEME_KEY, t); set({ theme: t }); },
}));
