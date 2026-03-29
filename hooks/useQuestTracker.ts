
import { useState, useEffect } from 'react';
import { MapQuest } from '../types';
import { generateDailyMapQuests } from '../utils/DailyQuestGen';
import { soundManager } from '../utils/SoundManager';

const STORAGE_KEY = 'nebula-pop-map-quests-v1';
const DATE_KEY = 'nebula-pop-map-quests-date';

export const useQuestTracker = (maxReachedLevel: number) => {
    const [quests, setQuests] = useState<MapQuest[]>([]);

    useEffect(() => {
        const today = new Date().toDateString();
        const savedDate = localStorage.getItem(DATE_KEY);
        const savedQuests = localStorage.getItem(STORAGE_KEY);

        if (savedDate === today && savedQuests) {
            setQuests(JSON.parse(savedQuests));
        } else {
            // Generate new quests based on current progress
            const newQuests = generateDailyMapQuests(maxReachedLevel);
            setQuests(newQuests);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newQuests));
            localStorage.setItem(DATE_KEY, today);
        }
    }, []); // Run once on mount

    useEffect(() => {
        if (quests.length === 0) return;

        let dirty = false;
        const updatedQuests = quests.map(q => {
            if (!q.isCompleted && maxReachedLevel >= q.targetLevel) {
                // Quest Complete!
                q.isCompleted = true;
                dirty = true;
                
                // Trigger Notification
                soundManager.playWin();
                if ('Notification' in window && Notification.permission === 'granted') {
                    new Notification("Map Quest Complete!", { body: q.description });
                }
            }
            return q;
        });

        if (dirty) {
            setQuests(updatedQuests);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedQuests));
        }
    }, [maxReachedLevel, quests]);

    return { quests };
};
