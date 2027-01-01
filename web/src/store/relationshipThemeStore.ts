import { create } from 'zustand';
import { getRelationships, type RelationshipSummary } from '../api/relationship';
import { TOKEN_STORAGE_KEY } from '../api/request';

interface RelationshipThemeState {
  relationships: RelationshipSummary[];
  loadFailed: boolean;
  hasCoupleRelationship: boolean;
  relationshipThemeLoaded: boolean;
  fetchRelationshipThemeStatus: () => Promise<void>;
  resetRelationshipThemeStatus: () => void;
}

let relationshipRequest = 0;

export const useRelationshipThemeStore = create<RelationshipThemeState>((set, get) => ({
  relationships: [],
  loadFailed: false,
  hasCoupleRelationship: false,
  relationshipThemeLoaded: false,
  fetchRelationshipThemeStatus: async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      get().resetRelationshipThemeStatus();
      return;
    }

    // A refresh after joining or leaving a space supersedes any older response.
    const request = ++relationshipRequest;
    const isCurrent = () => request === relationshipRequest && token === localStorage.getItem(TOKEN_STORAGE_KEY);
    try {
      const response = await getRelationships();
      if (!isCurrent()) return;
      const hasActiveCouple = response.data.data.some((item) => item.type === 'COUPLE' && item.status === 'ACTIVE');
      set({
        relationships: response.data.data,
        loadFailed: false,
        hasCoupleRelationship: hasActiveCouple,
        relationshipThemeLoaded: true,
      });
    } catch (error) {
      if (!isCurrent()) return;
      console.warn('Failed to load relationship theme status.', error);
      set({
        loadFailed: true,
        relationshipThemeLoaded: true,
      });
    }
  },
  resetRelationshipThemeStatus: () => {
    relationshipRequest++;
    set({
      relationships: [],
      loadFailed: false,
      hasCoupleRelationship: false,
      relationshipThemeLoaded: false,
    });
  },
}));
