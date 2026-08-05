/* ═══════════════════════════════════════════════════════════════
   In-memory cache with TTL — lightweight, no external deps
   ═══════════════════════════════════════════════════════════════ */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class AppCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private defaultTtl = 60_000; // 60s default

  /** Set a value with optional TTL in milliseconds */
  set<T>(key: string, value: T, ttl: number = this.defaultTtl): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttl });
  }

  /** Get a value, returns undefined if expired or missing */
  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  /** Delete a single key */
  delete(key: string): void {
    this.store.delete(key);
  }

  /** Invalidate all keys matching a prefix pattern (e.g. "settings:*") */
  invalidatePattern(pattern: string): void {
    const regex = new RegExp(
      "^" + pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\*", ".*") + "$"
    );
    for (const key of this.store.keys()) {
      if (regex.test(key)) this.store.delete(key);
    }
  }

  /** Clear the entire cache */
  clear(): void {
    this.store.clear();
  }
}

export const appCache = new AppCache();
