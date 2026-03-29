import { QuestReward, PowerupType } from '../types';

export interface CodeDefinition {
  code: string;
  reward: QuestReward;
  expiresAt?: number; // Optional timestamp
}

class CodeRedemptionManager {
  private redeemedCodes: string[] = [];
  private readonly STORAGE_KEY = 'nebula-pop-redeemed-codes';

  // Initially empty - codes will be added later
  private codes: CodeDefinition[] = [
    // Example codes can be added here later like:
    // {
    //   code: 'WELCOME2024',
    //   reward: { type: 'COIN', value: 500 }
    // }
  ];

  init(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        this.redeemedCodes = JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load redeemed codes', e);
      this.redeemedCodes = [];
    }
  }

  redeem(code: string): { success: boolean; reward?: QuestReward; error?: string } {
    // Normalize code to uppercase for consistency
    const normalizedCode = code.toUpperCase().trim();

    if (!normalizedCode) {
      return { success: false, error: 'Please enter a code' };
    }

    // Check if code exists in catalog
    const codeDef = this.codes.find(c => c.code === normalizedCode);
    if (!codeDef) {
      return { success: false, error: 'Invalid code' };
    }

    // Check if code has expired
    if (codeDef.expiresAt && Date.now() > codeDef.expiresAt) {
      return { success: false, error: 'Code has expired' };
    }

    // Check if already redeemed
    if (this.isRedeemed(normalizedCode)) {
      return { success: false, error: 'Code already redeemed' };
    }

    // Redeem the code
    this.redeemedCodes.push(normalizedCode);
    this.save();

    return { success: true, reward: codeDef.reward };
  }

  isRedeemed(code: string): boolean {
    return this.redeemedCodes.includes(code.toUpperCase().trim());
  }

  getRedeemedCodes(): string[] {
    return [...this.redeemedCodes];
  }

  // Method to add codes programmatically (for future use)
  addCode(codeDef: CodeDefinition): void {
    this.codes.push(codeDef);
  }

  // Method to remove codes (for admin purposes)
  removeCode(code: string): void {
    this.codes = this.codes.filter(c => c.code !== code.toUpperCase().trim());
  }

  private save(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.redeemedCodes));
    } catch (e) {
      console.error('Failed to save redeemed codes', e);
    }
  }

  // Factory reset helper
  factoryReset(): void {
    this.redeemedCodes = [];
    localStorage.removeItem(this.STORAGE_KEY);
  }
}

// Export singleton instance
export const codeRedemptionManager = new CodeRedemptionManager();
