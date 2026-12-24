import type { Logger } from '@nestjs/common';
import type Redis from 'ioredis';

/**
 * Counter primitives used by OtpService for rate limiting and account lockout.
 * Redis is used when configured; otherwise an in-process TTL map keeps OTP
 * verification usable on deployments without Redis (such as Render Free).
 */
export interface OtpRateLimitStore {
  increment(key: string, ttlSeconds: number): Promise<number>;
  ttl(key: string): Promise<number>;
  exists(key: string): Promise<boolean>;
  set(key: string, ttlSeconds: number): Promise<void>;
  del(...keys: string[]): Promise<void>;
}

interface MemoryEntry {
  value: number;
  expiresAt: number;
}

export class MemoryOtpRateLimitStore implements OtpRateLimitStore {
  private readonly entries = new Map<string, MemoryEntry>();

  private liveEntry(key: string, now = Date.now()): MemoryEntry | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }

  private pruneExpired(now = Date.now()): void {
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
  }

  async increment(key: string, ttlSeconds: number): Promise<number> {
    const now = Date.now();
    if (this.entries.size > 10_000) this.pruneExpired(now);
    const entry = this.liveEntry(key, now);
    if (entry) {
      entry.value += 1;
      return entry.value;
    }
    this.entries.set(key, { value: 1, expiresAt: now + ttlSeconds * 1000 });
    return 1;
  }

  async ttl(key: string): Promise<number> {
    const entry = this.liveEntry(key);
    if (!entry) return -2;
    return Math.max(1, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async exists(key: string): Promise<boolean> {
    return this.liveEntry(key) !== undefined;
  }

  async set(key: string, ttlSeconds: number): Promise<void> {
    this.entries.set(key, {
      value: 1,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(...keys: string[]): Promise<void> {
    for (const key of keys) this.entries.delete(key);
  }
}

export class RedisOtpRateLimitStore implements OtpRateLimitStore {
  constructor(private readonly redis: Redis) {}

  async increment(key: string, ttlSeconds: number): Promise<number> {
    const result = await this.redis.eval(
      `
        local count = redis.call('INCR', KEYS[1])

        if count == 1 then
          redis.call('EXPIRE', KEYS[1], ARGV[1])
        end

        return count
      `,
      1,
      key,
      ttlSeconds,
    );
    return Number(result);
  }

  async ttl(key: string): Promise<number> {
    return this.redis.ttl(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) === 1;
  }

  async set(key: string, ttlSeconds: number): Promise<void> {
    await this.redis.set(key, '1', 'EX', ttlSeconds);
  }

  async del(...keys: string[]): Promise<void> {
    await this.redis.del(...keys);
  }
}

/**
 * Redis-first store that falls back to memory for 15 seconds after a Redis
 * error, mirroring the auth session fallback circuit breaker.
 */
export class FallbackOtpRateLimitStore implements OtpRateLimitStore {
  private downUntil = 0;
  private static readonly COOLDOWN_MS = 15_000;

  constructor(
    private readonly primary: OtpRateLimitStore,
    private readonly secondary: OtpRateLimitStore,
    private readonly logger: Logger,
  ) {}

  private async viaPrimary<T>(
    label: string,
    operation: () => Promise<T>,
    fallback: () => Promise<T>,
  ): Promise<T> {
    if (Date.now() < this.downUntil) return fallback();
    try {
      return await operation();
    } catch (error) {
      this.downUntil = Date.now() + FallbackOtpRateLimitStore.COOLDOWN_MS;
      this.logger.warn(
        `Redis OTP ${label} failed (${(error as Error).message}); using in-memory fallback for ${FallbackOtpRateLimitStore.COOLDOWN_MS / 1000}s`,
      );
      return fallback();
    }
  }

  increment(key: string, ttlSeconds: number): Promise<number> {
    return this.viaPrimary(
      'increment',
      () => this.primary.increment(key, ttlSeconds),
      () => this.secondary.increment(key, ttlSeconds),
    );
  }

  ttl(key: string): Promise<number> {
    return this.viaPrimary(
      'ttl',
      () => this.primary.ttl(key),
      () => this.secondary.ttl(key),
    );
  }

  exists(key: string): Promise<boolean> {
    return this.viaPrimary(
      'exists',
      () => this.primary.exists(key),
      () => this.secondary.exists(key),
    );
  }

  set(key: string, ttlSeconds: number): Promise<void> {
    return this.viaPrimary(
      'set',
      () => this.primary.set(key, ttlSeconds),
      () => this.secondary.set(key, ttlSeconds),
    );
  }

  del(...keys: string[]): Promise<void> {
    return this.viaPrimary(
      'del',
      () => this.primary.del(...keys),
      () => this.secondary.del(...keys),
    );
  }
}

export function createOtpRateLimitStore(
  redis: Redis | null,
  logger: Logger,
): OtpRateLimitStore {
  const memory = new MemoryOtpRateLimitStore();
  if (!redis) {
    logger.warn(
      'REDIS_URL is not configured; OTP rate limiting uses in-memory counters.',
    );
    return memory;
  }
  return new FallbackOtpRateLimitStore(
    new RedisOtpRateLimitStore(redis),
    memory,
    logger,
  );
}
