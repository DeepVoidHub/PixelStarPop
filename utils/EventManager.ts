
import { SeasonalEvent, EventTheme, PhysicsModifiers } from '../types';

// Hardcoded holiday definitions
const HOLIDAYS: Partial<SeasonalEvent>[] = [
    {
        id: 'HALLOWEEN',
        name: 'Spooky Season',
        description: 'Ghostly bubbles and haunted rewards!',
        type: 'HOLIDAY',
        specialMechanic: 'GHOST_BUBBLES',
        theme: {
            backgroundGradient: ['#2e0202', '#4a0404'],
            particleType: 'ghost',
            primaryColor: '#f97316', // Orange
            accentColor: '#7c3aed' // Violet
        },
        physics: {
            ghostMode: true,
            gravity: 0.4 // Floatier
        }
    },
    {
        id: 'WINTER',
        name: 'Winter Wonderland',
        description: 'Slippery ice bubbles! Melt on pop.',
        type: 'HOLIDAY',
        specialMechanic: 'MELT_ON_POP',
        theme: {
            backgroundGradient: ['#0f172a', '#1e293b'],
            particleType: 'snow',
            primaryColor: '#38bdf8', // Sky Blue
            accentColor: '#ffffff'
        },
        physics: {
            friction: 0.999, // Very slippery
            bounceDamping: 0.8
        }
    },
    {
        id: 'VALENTINE',
        name: 'Season of Love',
        description: 'Share the love with bonus hearts.',
        type: 'HOLIDAY',
        specialMechanic: 'LOVE_BLAST',
        theme: {
            backgroundGradient: ['#4a0418', '#831843'],
            particleType: 'heart',
            primaryColor: '#f43f5e', // Rose
            accentColor: '#fda4af'
        },
        physics: {
            gravity: 0.45,
            bounceDamping: 0.7
        }
    },
    {
        id: 'SUMMER',
        name: 'Summer Splash',
        description: 'Cool off with refreshing rewards.',
        type: 'HOLIDAY',
        theme: {
            backgroundGradient: ['#0c4a6e', '#0ea5e9'],
            particleType: 'drop',
            primaryColor: '#facc15', // Yellow
            accentColor: '#0ea5e9' // Ocean Blue
        },
        physics: {
            gravity: 0.55 // Heavier (water pressure)
        }
    }
];

// Weekly Procedural Templates (7 Variants)
const WEEKLY_TEMPLATES: {
    name: string;
    suffix: string;
    description: string;
    theme: EventTheme;
    physics: PhysicsModifiers;
}[] = [
        {
            name: 'Slipstream', suffix: 'Surge',
            description: 'Low friction mode! Bubbles slide forever.',
            theme: {
                backgroundGradient: ['#083344', '#06b6d4'],
                particleType: 'star',
                primaryColor: '#22d3ee',
                accentColor: '#cffafe'
            },
            physics: { friction: 0.999, bounceDamping: 0.9 }
        },
        {
            name: 'Gale Force', suffix: 'Winds',
            description: 'High winds affecting projectile trajectory.',
            theme: {
                backgroundGradient: ['#374151', '#4b5563'],
                particleType: 'leaf',
                primaryColor: '#10b981',
                accentColor: '#d1fae5'
            },
            physics: { windX: 0.08 }
        },
        {
            name: 'Heavy', suffix: 'Metal',
            description: 'High gravity. Aim higher!',
            theme: {
                backgroundGradient: ['#171717', '#262626'],
                particleType: 'void',
                primaryColor: '#78716c',
                accentColor: '#a8a29e'
            },
            physics: { gravity: 0.9, bounceDamping: 0.3 }
        },
        {
            name: 'Zero', suffix: 'Gravity',
            description: 'Low gravity. Float like a butterfly.',
            theme: {
                backgroundGradient: ['#020617', '#1e1b4b'],
                particleType: 'star',
                primaryColor: '#8b5cf6',
                accentColor: '#ddd6fe'
            },
            physics: { gravity: 0.15, friction: 0.99 }
        },
        {
            name: 'Phantom', suffix: 'Protocol',
            description: 'Visibility unstable. Watch out!',
            theme: {
                backgroundGradient: ['#0f172a', '#312e81'],
                particleType: 'ghost',
                primaryColor: '#6366f1',
                accentColor: '#c7d2fe'
            },
            physics: { ghostMode: true, friction: 0.97 }
        },
        {
            name: 'Hyper', suffix: 'Bounce',
            description: 'Super elastic bubbles. Bank shots enabled.',
            theme: {
                backgroundGradient: ['#4c1d95', '#8b5cf6'],
                particleType: 'star',
                primaryColor: '#d8b4fe',
                accentColor: '#f3e8ff'
            },
            physics: { bounceDamping: 0.9, friction: 0.98 }
        }
    ];

class EventManager {

    getCurrentEvent(): SeasonalEvent {
        const now = new Date();
        const month = now.getMonth(); // 0-11
        const day = now.getDate();

        // 1. Check Specific Holidays (Overrides Weekly)

        // Halloween: Oct 20 - Nov 2
        if ((month === 9 && day >= 20) || (month === 10 && day <= 2)) {
            return this.hydrateEvent(HOLIDAYS.find(h => h.id === 'HALLOWEEN')!, now);
        }

        // Winter: Dec 15 - Jan 5
        if ((month === 11 && day >= 15) || (month === 0 && day <= 5)) {
            return this.hydrateEvent(HOLIDAYS.find(h => h.id === 'WINTER')!, now);
        }

        // Valentines: Feb 10 - Feb 16
        if (month === 1 && day >= 10 && day <= 16) {
            return this.hydrateEvent(HOLIDAYS.find(h => h.id === 'VALENTINE')!, now);
        }

        // Summer: July 1 - July 14
        if (month === 6 && day >= 1 && day <= 14) {
            return this.hydrateEvent(HOLIDAYS.find(h => h.id === 'SUMMER')!, now);
        }

        // 2. Fallback to Weekly Live Time Mode
        return this.generateWeeklyEvent(now);
    }

    private hydrateEvent(partial: Partial<SeasonalEvent>, now: Date): SeasonalEvent {
        // Events reset every 12 hours
        const endsAt = now.getTime() + (12 * 60 * 60 * 1000); // 12 hours in milliseconds

        return {
            rewardBonusMultiplier: 1.5,
            active: true,
            endsAt: endsAt,
            physics: {}, // Default empty physics
            ...partial
        } as SeasonalEvent;
    }

    private generateWeeklyEvent(date: Date): SeasonalEvent {
        // Use week number as seed for template selection
        const startOfYear = new Date(date.getFullYear(), 0, 1);
        const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
        const weekNum = Math.ceil(days / 7);

        // Cycle through templates based on week number
        const templateIndex = weekNum % WEEKLY_TEMPLATES.length;
        const template = WEEKLY_TEMPLATES[templateIndex];

        // Events reset every 12 hours
        const endsAt = date.getTime() + (12 * 60 * 60 * 1000); // 12 hours in milliseconds

        return {
            id: `WEEKLY_${date.getFullYear()}_${weekNum}`,
            name: `${template.name} ${template.suffix}`,
            description: template.description,
            type: 'WEEKLY',
            rewardBonusMultiplier: 1.25,
            active: true,
            theme: template.theme,
            physics: template.physics,
            endsAt: endsAt
        };
    }
}

export const eventManager = new EventManager();
