import Taro from '@tarojs/taro';
import { create } from 'zustand';
import { getUnreadCount } from '../api/notification';
import { getRelationships, type RelationshipSummary } from '../api/relationship';

export type Theme = 'auto' | 'colorful' | 'grayscale';
const storedTheme = Taro.getStorageSync('lifelink_theme');

interface AppState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  selectedRelationshipId?: number;
  unreadNotificationCount: number;
  hasCoupleRelationship: boolean;
  relationships: RelationshipSummary[];
  setSelectedRelationshipId: (id?: number) => void;
  refreshUnreadCount: () => Promise<void>;
  refreshRelationshipsAndTheme: () => Promise<RelationshipSummary[]>;
  resetAppState: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  theme: storedTheme === 'colorful' || storedTheme === 'grayscale' ? storedTheme : 'auto',
  setTheme: (theme) => {
    set({ theme });
    Taro.setStorageSync('lifelink_theme', theme);
  },
  selectedRelationshipId: undefined,
  unreadNotificationCount: 0,
  hasCoupleRelationship: false,
  relationships: [],
  setSelectedRelationshipId: (id) => set({ selectedRelationshipId: id }),
  refreshUnreadCount: async () => {
    const result = await getUnreadCount();
    set({ unreadNotificationCount: result.count || 0 });
  },
  refreshRelationshipsAndTheme: async () => {
    const relationships = await getRelationships();
    const hasCoupleRelationship = relationships.some(
      (item) => item.type === 'COUPLE' && item.status === 'ACTIVE'
    );
    set((state) => ({
      relationships, hasCoupleRelationship,
      selectedRelationshipId: relationships.find((item) => item.id === state.selectedRelationshipId)?.id
    }));
    return relationships;
  },
  resetAppState: () => {
    set({
      selectedRelationshipId: undefined,
      unreadNotificationCount: 0,
      hasCoupleRelationship: false,
      relationships: []
    });
  }
}));
