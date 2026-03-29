class BalancerAI {
    /**
     * Calculates a difficulty multiplier based on recent player performance.
     * Returns a float, where 1.0 is standard. < 1.0 is easier, > 1.0 is harder.
     */
    getDifficultyMultiplier(currentLevel: number): number {
        // Analytics history removed for standalone version
        const history: any[] = [];
        
        // Need at least a few games to form an opinion
        if (history.length < 3) {
            // Early levels should always remain somewhat easy
            if (currentLevel < 10) return 0.8;
            return 1.0;
        }

        // Analyze last 10 games
        const recent = history.slice(-10);
        const wins = recent.filter(h => h.result === 'WIN');
        const losses = recent.filter(h => h.result === 'LOSS');
        
        let multiplier = 1.0;
        
        // 1. Fail Rate Logic
        // If user is losing > 60% of recent games, significantly reduce difficulty
        const failRate = losses.length / recent.length;
        if (failRate >= 0.6) {
            multiplier -= 0.2; // -20% difficulty
        } else if (failRate >= 0.4) {
            multiplier -= 0.1; // -10% difficulty
        } else if (failRate === 0 && recent.length >= 5) {
            // Winning streak? Increase slightly
            multiplier += 0.05;
        }

        // 2. Shot Efficiency Logic (Struggle detection)
        // If user wins but takes > 20 shots on average, they are struggling.
        if (wins.length > 0) {
            const avgShots = wins.reduce((sum, h) => sum + h.shots, 0) / wins.length;
            
            if (avgShots > 25) {
                multiplier -= 0.15; // Struggling heavily
            } else if (avgShots > 18) {
                multiplier -= 0.05; // Struggling slightly
            } else if (avgShots < 8) {
                // Speed running, too easy
                multiplier += 0.15;
            }
        }

        // 3. Level Cap Logic
        // Early levels should always remain somewhat easy regardless of skill
        if (currentLevel < 10) {
            multiplier = Math.min(multiplier, 0.8);
        }

        // Clamp values to sane limits (0.5x to 1.5x)
        return Math.max(0.5, Math.min(1.5, multiplier));
    }

    getReport() {
        const mult = this.getDifficultyMultiplier(10); // Simulation
        return {
            recommendedMultiplier: mult,
            reason: mult < 1.0 ? "Player struggling or early level" : mult > 1.0 ? "Player cruising" : "Balanced"
        };
    }
}

export const balancerAI = new BalancerAI();
