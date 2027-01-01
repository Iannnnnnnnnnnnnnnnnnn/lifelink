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

export const useRelationshipThemeStore = create<RelationshipThemeState>((set) => ({
  relationships: [],
  loadFailed: false,
  hasCoupleRelationship: false,
  relationshipThemeLoaded: false,
  fetchRelationshipThemeStatus: async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      set({
        relationships: [],
        loadFailed: false,
        hasCoupleRelationship: false,
        relationshipThemeLoaded: false,
      });
      return;
    }

    try {
      const response = await getRelationships();
      if (token !== localStorage.getItem(TOKEN_STORAGE_KEY)) return;
      const hasActiveCouple = response.data.data.some((item) => item.type === 'COUPLE' && item.status === 'ACTIVE');
      set({
        relationships: response.data.data,
        loadFailed: false,
        hasCoupleRelationship: hasActiveCouple,
        relationshipThemeLoaded: true,
      });
    } catch (error) {
      if (token !== localStorage.getItem(TOKEN_STORAGE_KEY)) return;
      console.warn('Failed to load relationship theme status.', error);
      set({
        loadFailed: true,
        relationshipThemeLoaded: true,
      });
    }
  },
  resetRelationshipThemeStatus: () => {
    set({
      relationships: [],
      loadFailed: false,
      hasCoupleRelationship: false,
      relationshipThemeLoaded: false,
    });
  },
}));
