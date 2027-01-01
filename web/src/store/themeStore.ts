import { create } from 'zustand';

export type ThemePreference = 'colorful' | 'minimal';

const storageKey = 'lifelink_theme';

function initialTheme(): ThemePreference {
  try {
    return localStorage.getItem(storageKey) === 'minimal' ? 'minimal' : 'colorful';
  } catch {
    return 'colorful';
  }
}

interface ThemeState {
  preference: ThemePreference;
  setPreference: (theme: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: initialTheme(),
  setPreference: (preference) => {
    set({ preference });
    try {
      localStorage.setItem(storageKey, preference);
    } catch {
      // Private browsing can disable storage. Keep the choice for this session.
    }
  },
}));
