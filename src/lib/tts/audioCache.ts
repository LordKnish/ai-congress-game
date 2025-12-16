
export class AudioCache {
  private cache: Map<string, ArrayBuffer>;
  private maxEntries: number;

  constructor(maxEntries: number = 50) {
    this.cache = new Map();
    this.maxEntries = maxEntries;
  }

  private generateKey(text: string, voiceId: string): string {
    // Simple hash or just concatenation
    return `${voiceId}:${text}`;
  }

  public get(text: string, voiceId: string): ArrayBuffer | undefined {
    const key = this.generateKey(text, voiceId);
    return this.cache.get(key);
  }

  public set(text: string, voiceId: string, buffer: ArrayBuffer): void {
    const key = this.generateKey(text, voiceId);
    
    // Simple LRU-like behavior: delete if exists to move to end (if Map preserves insertion order)
    // JS Map preserves insertion order.
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      // Remove oldest
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }

    this.cache.set(key, buffer);
  }

  public clear(): void {
    this.cache.clear();
  }
}

// Singleton instance
export const audioCache = new AudioCache();
