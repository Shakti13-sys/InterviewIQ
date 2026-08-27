import { create } from 'zustand';

interface UIState {
  settingsOpen: boolean;
  helpOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  openHelp: () => void;
  closeHelp: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  settingsOpen: false,
  helpOpen: false,
  openSettings: () => set({ settingsOpen: true, helpOpen: false }),
  closeSettings: () => set({ settingsOpen: false }),
  openHelp: () => set({ helpOpen: true, settingsOpen: false }),
  closeHelp: () => set({ helpOpen: false }),
}));
