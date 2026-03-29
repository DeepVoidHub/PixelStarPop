
// Deterministic generator for Hidden Warped Zones
// Uses high-frequency noise to place secrets sparsely

class SecretGen {
    private seed: number = 99999;

    // Simple hash for deterministic randomness at coords
    private hash(x: number, y: number): number {
        let n = Math.sin(x * 12.9898 + y * 78.233 + this.seed) * 43758.5453;
        return n - Math.floor(n);
    }

    public isSecretNode(level: number, x: number, y: number): boolean {
        // Must allow standard nodes first (don't overwrite critical path too often)
        // Secrets shouldn't be on Boss/Milestone levels
        if (level % 10 === 0) return false;

        // Use noise threshold for rarity
        // Approx 2-3% chance per node
        const n = this.hash(x * 0.1, y * 0.1); // High frequency noise
        return n > 0.98;
    }
}

export const secretGen = new SecretGen();
