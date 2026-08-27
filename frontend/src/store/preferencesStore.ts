import { create } from 'zustand';

export type FontSize = 'small' | 'medium' | 'large';

interface PreferencesState {
  reduceMotion: boolean;
  soundEffects: boolean;
  autoScroll: boolean;
  fontSize: FontSize;
  setReduceMotion: (v: boolean) => void;
  setSoundEffects: (v: boolean) => void;
  setAutoScroll: (v: boolean) => void;
  setFontSize: (v: FontSize) => void;
}

const KEY = 'interviewiq-prefs';

function loadPrefs() {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem(KEY) ?? ''); } catch { return null; }
}

function savePrefs(p: Partial<PreferencesState>) {
  if (typeof window === 'undefined') return;
  const cur = loadPrefs() ?? {};
  localStorage.setItem(KEY, JSON.stringify({ ...cur, ...p }));
}

function applyRootAttr(key: string, value: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute(key, value);
}

const initial = loadPrefs();

if (typeof window !== 'undefined') {
  applyRootAttr('data-reduce-motion', String(initial?.reduceMotion ?? false));
  applyRootAttr('data-font-size', initial?.fontSize ?? 'medium');
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  reduceMotion: initial?.reduceMotion ?? false,
  soundEffects: initial?.soundEffects ?? false,
  autoScroll: initial?.autoScroll ?? true,
  fontSize: initial?.fontSize ?? 'medium',
  setReduceMotion: (v) => { savePrefs({ reduceMotion: v }); applyRootAttr('data-reduce-motion', String(v)); set({ reduceMotion: v }); },
  setSoundEffects: (v) => { savePrefs({ soundEffects: v }); set({ soundEffects: v }); },
  setAutoScroll: (v) => { savePrefs({ autoScroll: v }); set({ autoScroll: v }); },
  setFontSize: (v) => { savePrefs({ fontSize: v }); applyRootAttr('data-font-size', v); set({ fontSize: v }); },
}));
