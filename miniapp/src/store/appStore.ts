import { create } from 'zustand';
import { getUnreadCount } from '../api/notification';
import { getRelationships, type RelationshipSummary } from '../api/relationship';
import { useAuthStore } from './authStore';

interface AppState {
  selectedRelationshipId?: number;
  unreadNotificationCount: number;
  hasCoupleRelationship: boolean;
  relationships: RelationshipSummary[];
  setSelectedRelationshipId: (id?: number) => void;
  refreshUnreadCount: () => Promise<void>;
  refreshRelationshipsAndTheme: () => Promise<RelationshipSummary[]>;
  resetAppState: () => void;
}

let relationshipRequest = 0;

export const useAppStore = create<AppState>((set, get) => ({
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
    if (!useAuthStore.getState().token) return [];
    const request = ++relationshipRequest;
    const relationships = await getRelationships();
    if (request !== relationshipRequest) return get().relationships;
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
    relationshipRequest++;
    set({
      selectedRelationshipId: undefined,
      unreadNotificationCount: 0,
      hasCoupleRelationship: false,
      relationships: []
    });
  }
}));

// A session can also end through a 401 response, outside the profile page.
useAuthStore.subscribe((state, previous) => {
  if (state.token !== previous.token) useAppStore.getState().resetAppState();
});
