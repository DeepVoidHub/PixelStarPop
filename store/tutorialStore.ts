import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface TutorialState {
    hasSeenMainTutorial: boolean;
    hasSeenLevelTutorial: boolean;

    completeMainTutorial: () => void;
    completeLevelTutorial: () => void;
    resetTutorials: () => void;
    skipAllTutorials: () => void;
}

export const useTutorialStore = create<TutorialState>()(
    persist(
        (set) => ({
            hasSeenMainTutorial: false,
            hasSeenLevelTutorial: false,

            completeMainTutorial: () => set({ hasSeenMainTutorial: true }),
            completeLevelTutorial: () => set({ hasSeenLevelTutorial: true }),

            resetTutorials: () => set({
                hasSeenMainTutorial: false,
                hasSeenLevelTutorial: false
            }),

            skipAllTutorials: () => set({
                hasSeenMainTutorial: true,
                hasSeenLevelTutorial: true
            })
        }),
        {
            name: 'nebula-pop-tutorial-storage',
            storage: createJSONStorage(() => localStorage)
        }
    )
);
