/**
 * Shared key-value & fixed-window rate-limit store abstraction.
 * - Production serverless (Vercel): uses Upstash Redis REST API when
 *   UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured.
 * - Local development & tests: uses in-memory store without requiring cloud credentials.
 */

export interface RateLimitCheckResult {
  count: number;
  resetAtMs: number;
  storeMode: 'distributed_redis' | 'memory' | 'degraded_local_guard';
}

export interface SharedStore {
  readonly mode: 'distributed_redis' | 'memory';
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  incrementWindow(key: string, windowSeconds: number): Promise<RateLimitCheckResult>;
  clear(): void;
}

interface MemoryValueEntry {
  serialized: string;
  expiresAt: number;
}

interface MemoryCounterEntry {
  count: number;
  resetAtMs: number;
}

export class MemorySharedStore implements SharedStore {
  readonly mode = 'memory' as const;
  private kv = new Map<string, MemoryValueEntry>();
  private counters = new Map<string, MemoryCounterEntry>();

  async get<T>(key: string): Promise<T | null> {
    const entry = this.kv.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.kv.delete(key);
      return null;
    }
    return JSON.parse(entry.serialized) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    this.kv.set(key, {
      serialized: JSON.stringify(value),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async incrementWindow(key: string, windowSeconds: number): Promise<RateLimitCheckResult> {
    const now = Date.now();
    const existing = this.counters.get(key);
    if (!existing || existing.resetAtMs <= now) {
      const resetAtMs = now + windowSeconds * 1000;
      this.counters.set(key, { count: 1, resetAtMs });
      return { count: 1, resetAtMs, storeMode: 'memory' };
    }
    existing.count += 1;
    return { count: existing.count, resetAtMs: existing.resetAtMs, storeMode: 'memory' };
  }

  clear(): void {
    this.kv.clear();
    this.counters.clear();
  }
}

export class UpstashRedisStore implements SharedStore {
  readonly mode = 'distributed_redis' as const;
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fetchImpl: typeof fetch;
  private readonly emergencyFallback = new MemorySharedStore();

  constructor(baseUrl: string, token: string, fetchImpl: typeof fetch = fetch) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.token = token;
    this.fetchImpl = fetchImpl;
  }

  private async runCommand<T>(command: Array<string | number>): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await this.fetchImpl(this.baseUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Upstash Redis HTTP ${response.status}`);
      }
      const json = (await response.json()) as { result?: T; error?: string };
      if (json.error) {
        throw new Error(`Upstash Redis error: ${json.error}`);
      }
      return json.result as T;
    } finally {
      clearTimeout(timeout);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.runCommand<string | null>(['GET', key]);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      // Safe cache degradation: never crash or log user coordinates
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    try {
      await this.runCommand(['SET', key, JSON.stringify(value), 'EX', Math.max(1, Math.round(ttlSeconds))]);
    } catch {
      // Safe cache write failure: proceed without crashing request
    }
  }

  async incrementWindow(key: string, windowSeconds: number): Promise<RateLimitCheckResult> {
    const windowBucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const bucketKey = `${key}:${windowBucket}`;
    const resetAtMs = (windowBucket + 1) * windowSeconds * 1000;

    try {
      const count = await this.runCommand<number>(['INCR', bucketKey]);
      if (count === 1) {
        void this.runCommand(['EXPIRE', bucketKey, windowSeconds + 5]).catch(() => undefined);
      }
      return {
        count,
        resetAtMs,
        storeMode: 'distributed_redis',
      };
    } catch {
      // NEVER silently fall back to unlimited requests when distributed store fails:
      // enforce a stricter local per-instance guard so abuse protection stays active.
      const fallbackResult = await this.emergencyFallback.incrementWindow(bucketKey, windowSeconds);
      return {
        ...fallbackResult,
        storeMode: 'degraded_local_guard',
      };
    }
  }

  clear(): void {
    this.emergencyFallback.clear();
  }
}

export function createSharedStore(fetchImpl: typeof fetch = fetch): SharedStore {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return new UpstashRedisStore(url, token, fetchImpl);
  }
  return new MemorySharedStore();
}
