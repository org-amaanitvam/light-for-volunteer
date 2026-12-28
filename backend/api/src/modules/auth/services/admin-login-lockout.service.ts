import { createHash } from 'crypto';
import {
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './session.store';

export const MAX_ADMIN_LOGIN_ATTEMPTS = 5;
export const ADMIN_LOGIN_LOCK_TTL_SECONDS = 15 * 60; // 15 minutes
export const ADMIN_LOGIN_ATTEMPTS_PREFIX = 'auth:admin-login:attempts:';
export const ADMIN_LOGIN_LOCK_PREFIX = 'auth:admin-login:lock:';

/**
 * Atomically checks lock state, increments the failure counter (setting TTL on
 * the first failure), and promotes the account to a 15-minute lock on the 5th
 * consecutive failure. Never resets/extends the TTL if already locked.
 *
 * KEYS[1] = attempts key
 * KEYS[2] = lock key
 * ARGV[1] = maxAttempts
 * ARGV[2] = lockTtlSeconds
 *
 * Returns: { locked (0|1), failures, retryAfterSeconds }
 */
export const RECORD_FAILURE_LUA = `
if redis.call('EXISTS', KEYS[2]) == 1 then
  local remaining = redis.call('TTL', KEYS[2])
  if remaining < 0 then remaining = tonumber(ARGV[2]) end
  return {1, tonumber(ARGV[1]), remaining}
end

local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
end

if count >= tonumber(ARGV[1]) then
  redis.call('SET', KEYS[2], '1', 'EX', tonumber(ARGV[2]))
  redis.call('DEL', KEYS[1])
  return {1, count, tonumber(ARGV[2])}
end

return {0, count, 0}
`;

/**
 * Atomically clears the failed-attempt counter only if the account is NOT
 * currently locked, preventing a concurrent valid login from bypassing a lock
 * engaged while password verification was in flight.
 *
 * KEYS[1] = attempts key
 * KEYS[2] = lock key
 *
 * Returns: 1 if unlocked and cleared, 0 if locked.
 */
export const CLEAR_IF_UNLOCKED_LUA = `
if redis.call('EXISTS', KEYS[2]) == 1 then
  return 0
end

redis.call('DEL', KEYS[1])
return 1
`;

export interface AdminLoginFailureResult {
  locked: boolean;
  failures: number;
  retryAfterSeconds: number;
}

export function hashAdminAccountKey(userId: string): string {
  return createHash('sha256')
    .update(userId.trim().toLowerCase())
    .digest('hex');
}

export function adminLoginAttemptsKey(userId: string): string {
  return `${ADMIN_LOGIN_ATTEMPTS_PREFIX}${hashAdminAccountKey(userId)}`;
}

export function adminLoginLockKey(userId: string): string {
  return `${ADMIN_LOGIN_LOCK_PREFIX}${hashAdminAccountKey(userId)}`;
}

/**
 * Persistent, atomic, Redis-backed lockout state for admin login.
 *
 * Reuses the shared `REDIS_CLIENT` provided by `AuthModule`. Fails closed
 * (HTTP 503) whenever Redis is missing, not ready, or errors — never silently
 * bypassing lockout enforcement. Stores only hashed-account integer counters
 * and lock flags; never passwords, password hashes, or emails.
 */
@Injectable()
export class AdminLoginLockoutService {
  private readonly logger = new Logger(AdminLoginLockoutService.name);

  constructor(
    @Optional() @Inject(REDIS_CLIENT) private readonly redis: Redis | null,
  ) {}

  async isLocked(userId: string): Promise<boolean> {
    const client = this.requireReadyClient('check');
    try {
      const exists = await client.exists(adminLoginLockKey(userId));
      return exists === 1;
    } catch (error) {
      throw this.failClosed('check', error);
    }
  }

  async recordFailure(userId: string): Promise<AdminLoginFailureResult> {
    const client = this.requireReadyClient('recordFailure');
    try {
      const raw = await client.eval(
        RECORD_FAILURE_LUA,
        2,
        adminLoginAttemptsKey(userId),
        adminLoginLockKey(userId),
        MAX_ADMIN_LOGIN_ATTEMPTS,
        ADMIN_LOGIN_LOCK_TTL_SECONDS,
      );
      const [lockedFlag, failures, retryAfter] = Array.isArray(raw)
        ? raw
        : [1, MAX_ADMIN_LOGIN_ATTEMPTS, ADMIN_LOGIN_LOCK_TTL_SECONDS];
      return {
        locked: Number(lockedFlag) === 1,
        failures: Number(failures),
        retryAfterSeconds: Math.max(0, Number(retryAfter)),
      };
    } catch (error) {
      throw this.failClosed('recordFailure', error);
    }
  }

  async clearIfNotLocked(userId: string): Promise<boolean> {
    const client = this.requireReadyClient('clearIfNotLocked');
    try {
      const result = await client.eval(
        CLEAR_IF_UNLOCKED_LUA,
        2,
        adminLoginAttemptsKey(userId),
        adminLoginLockKey(userId),
      );
      return Number(result) === 1;
    } catch (error) {
      throw this.failClosed('clearIfNotLocked', error);
    }
  }

  private requireReadyClient(operation: string): Redis {
    if (!this.redis || this.redis.status !== 'ready') {
      const reason = !this.redis ? 'not_configured' : `status_${this.redis.status}`;
      this.logger.error(
        `Admin login lockout unavailable during ${operation} (${reason}). Failing closed.`,
      );
      throw new ServiceUnavailableException(
        'Admin login is temporarily unavailable',
      );
    }
    return this.redis;
  }

  private failClosed(operation: string, error: unknown): ServiceUnavailableException {
    const code =
      (error as { code?: string })?.code ??
      (error instanceof Error ? error.name : 'UnknownError');
    this.logger.error(
      `Admin login lockout Redis error during ${operation} (${code}). Failing closed.`,
    );
    return new ServiceUnavailableException(
      'Admin login is temporarily unavailable',
    );
  }
}
