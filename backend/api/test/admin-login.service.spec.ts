import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type Redis from 'ioredis';
import type { Repository } from 'typeorm';
import type { AuditLog } from '../src/database/entities/audit-log.entity';
import {
  ADMIN_LOGIN_LOCK_TTL_SECONDS,
  AdminLoginLockoutService,
  CLEAR_IF_UNLOCKED_LUA,
  MAX_ADMIN_LOGIN_ATTEMPTS,
  RECORD_FAILURE_LUA,
  adminLoginAttemptsKey,
  adminLoginLockKey,
} from '../src/modules/auth/services/admin-login-lockout.service';
import { AuthService } from '../src/modules/auth/services/auth.service';
import type { ExchangeService } from '../src/modules/auth/services/exchange.service';
import type { SessionStore } from '../src/modules/auth/services/session.store';
import type { TokenService } from '../src/modules/auth/services/token.service';
import type { User } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';

const PASSWORD = 'AdminPassword!123';
const WRONG_PASSWORD = 'WrongPassword!999';

interface RedisEntry {
  value: string;
  expiresAtMs: number;
}

/**
 * Deterministic in-process Redis double mirroring the exact semantics of the
 * atomic Lua scripts used by `AdminLoginLockoutService`.
 * Used for unit tests with fake wall-clock time; real Redis atomicity,
 * multi-instance sharing, and API restart persistence are verified in E2E.
 */
class FakeRedis {
  public status = 'ready';
  public readonly store = new Map<string, RedisEntry>();
  public nowMs = Date.now();
  public failNextWith: Error | null = null;

  private live(key: string): RedisEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (this.nowMs >= entry.expiresAtMs) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  private assertHealthy(): void {
    if (this.failNextWith) {
      const err = this.failNextWith;
      this.failNextWith = null;
      throw err;
    }
  }

  async exists(key: string): Promise<number> {
    this.assertHealthy();
    return this.live(key) ? 1 : 0;
  }

  async eval(script: string, _numKeys: number, ...args: Array<string | number>): Promise<unknown> {
    this.assertHealthy();
    const attemptsKey = String(args[0]);
    const lockKey = String(args[1]);

    if (script === RECORD_FAILURE_LUA) {
      const maxAttempts = Number(args[2]);
      const ttlSeconds = Number(args[3]);
      const lock = this.live(lockKey);
      if (lock) {
        const remaining = Math.max(1, Math.ceil((lock.expiresAtMs - this.nowMs) / 1000));
        return [1, maxAttempts, remaining];
      }

      const existing = this.live(attemptsKey);
      const count = existing ? Number(existing.value) + 1 : 1;
      const expiresAtMs = existing ? existing.expiresAtMs : this.nowMs + ttlSeconds * 1000;
      this.store.set(attemptsKey, { value: String(count), expiresAtMs });

      if (count >= maxAttempts) {
        this.store.set(lockKey, { value: '1', expiresAtMs: this.nowMs + ttlSeconds * 1000 });
        this.store.delete(attemptsKey);
        return [1, count, ttlSeconds];
      }
      return [0, count, 0];
    }

    if (script === CLEAR_IF_UNLOCKED_LUA) {
      if (this.live(lockKey)) return 0;
      this.store.delete(attemptsKey);
      return 1;
    }

    throw new Error('Unexpected Lua script');
  }

  advanceSeconds(seconds: number): void {
    this.nowMs += seconds * 1000;
  }

  snapshotValues(): string {
    return JSON.stringify(
      [...this.store.entries()].map(([k, v]) => [k, v.value]),
    );
  }
}

function makeUser(overrides: Partial<User>): User {
  const now = new Date('2026-01-01T00:00:00.000Z');
  return {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'admin@example.org',
    passwordHash: null,
    name: 'Admin User',
    role: 'admin',
    phone: null,
    city: null,
    refreshTokenHash: null,
    googleId: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as User;
}

describe('AuthService.adminLogin with Redis lockout (unit)', () => {
  let usersService: UsersService;
  let userRecords: Map<string, User>;
  let savedAudits: Array<Record<string, unknown>>;
  let fakeRedis: FakeRedis;
  let lockoutService: AdminLoginLockoutService;
  let authService: AuthService;
  let passwordHash: string;

  const createAuthService = (redisClient: Redis | null) => {
    const tokenService = {
      newTokenId: jest.fn(() => 'jti-123'),
      signAccessToken: jest.fn(async () => 'access-token-123'),
      signRefreshToken: jest.fn(async () => 'refresh-token-123'),
      hash: jest.fn((t: string) => `hash:${t}`),
    } as unknown as TokenService;

    const sessionStore = {
      kind: 'redis',
      saveActive: jest.fn(async () => undefined),
    } as unknown as SessionStore;

    const auditRepo = {
      create: jest.fn((data: Record<string, unknown>) => data),
      save: jest.fn(async (record: Record<string, unknown>) => {
        savedAudits.push(record);
        return record;
      }),
    } as unknown as Repository<AuditLog>;

    const lockout = new AdminLoginLockoutService(redisClient);
    const auth = new AuthService(
      usersService,
      tokenService,
      {} as ExchangeService,
      sessionStore,
      auditRepo,
      lockout,
    );
    return { auth, lockout };
  };

  beforeAll(async () => {
    passwordHash = await argon2.hash(PASSWORD);
  });

  beforeEach(() => {
    userRecords = new Map();
    savedAudits = [];
    fakeRedis = new FakeRedis();

    const userRepo = {
      findOne: jest.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email) {
          return [...userRecords.values()].find((u) => u.email === where.email) ?? null;
        }
        if (where.id) {
          return userRecords.get(where.id) ?? null;
        }
        return null;
      }),
    } as unknown as Repository<User>;

    usersService = new UsersService(userRepo);
    const created = createAuthService(fakeRedis as unknown as Redis);
    authService = created.auth;
    lockoutService = created.lockout;
  });

  it('succeeds for an admin with valid credentials, returns normal tokens, clears counter, and logs success without password', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000010',
      email: 'admin@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    const result = await authService.adminLogin(
      { email: ' ADMIN@example.org ', password: PASSWORD },
      '203.0.113.10',
    );

    expect(result.accessToken).toBe('access-token-123');
    expect(result.refreshToken).toBe('refresh-token-123');
    expect(result.user.email).toBe('admin@example.org');
    expect(result.user.role).toBe('admin');

    expect(savedAudits).toHaveLength(1);
    const audit = savedAudits[0]!;
    expect(audit.action).toBe('admin login success');
    expect(audit.entity_type).toBe('admin');
    expect(audit.entity_id).toBe(admin.id);
    expect(audit.admin).toEqual({ id: admin.id });
    expect((audit.details as Record<string, unknown>).ip).toBe('203.0.113.10');
    expect((audit.details as Record<string, unknown>).email).toBe('admin@example.org');
    expect(typeof (audit.details as Record<string, unknown>).timestamp).toBe('string');
    expect(JSON.stringify(audit)).not.toContain(PASSWORD);
    expect(fakeRedis.snapshotValues()).not.toContain(PASSWORD);
    expect(fakeRedis.snapshotValues()).not.toContain(passwordHash);
  });

  it('rejects a wrong password with "Invalid credentials" and never stores password/hash/email in Redis', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000011',
      email: 'admin2@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    await expect(
      authService.adminLogin(
        { email: admin.email, password: WRONG_PASSWORD },
        '203.0.113.11',
      ),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

    expect(fakeRedis.store.has(adminLoginAttemptsKey(admin.id))).toBe(true);
    expect(fakeRedis.store.get(adminLoginAttemptsKey(admin.id))?.value).toBe('1');
    const serializedRedis = fakeRedis.snapshotValues();
    expect(serializedRedis).not.toContain(WRONG_PASSWORD);
    expect(serializedRedis).not.toContain(PASSWORD);
    expect(serializedRedis).not.toContain(passwordHash);
    expect(serializedRedis).not.toContain(admin.email);

    expect(savedAudits).toHaveLength(1);
    expect(savedAudits[0]!.action).toBe('admin login failed');
    expect(JSON.stringify(savedAudits[0])).not.toContain(WRONG_PASSWORD);
  });

  it('rejects volunteer and organisation accounts with the same "Invalid credentials" message', async () => {
    const volunteer = makeUser({
      id: '00000000-0000-4000-8000-000000000012',
      email: 'vol@example.org',
      role: 'volunteer',
      passwordHash,
    });
    const org = makeUser({
      id: '00000000-0000-4000-8000-000000000013',
      email: 'org@example.org',
      role: 'organisation',
      passwordHash,
    });
    userRecords.set(volunteer.id, volunteer);
    userRecords.set(org.id, org);

    await expect(
      authService.adminLogin({ email: volunteer.email, password: PASSWORD }, '203.0.113.12'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

    await expect(
      authService.adminLogin({ email: org.email, password: PASSWORD }, '203.0.113.13'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

    expect(savedAudits).toHaveLength(2);
    expect(savedAudits[0]!.admin).toBeNull();
    expect(savedAudits[0]!.entity_id).toBe(volunteer.id);
    expect(savedAudits[1]!.admin).toBeNull();
    expect(savedAudits[1]!.entity_id).toBe(org.id);
    expect(JSON.stringify(savedAudits)).not.toContain(PASSWORD);
  });

  it('locks after 5 consecutive failures for exactly 15 minutes and unlocks after expiry', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000014',
      email: 'locked@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    for (let i = 0; i < MAX_ADMIN_LOGIN_ATTEMPTS; i++) {
      await expect(
        authService.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.14'),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    }

    expect(fakeRedis.store.has(adminLoginLockKey(admin.id))).toBe(true);
    expect(fakeRedis.store.has(adminLoginAttemptsKey(admin.id))).toBe(false);

    // Correct password must be rejected while locked.
    await expect(
      authService.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.14'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

    // 14m59s later: still locked.
    fakeRedis.advanceSeconds(ADMIN_LOGIN_LOCK_TTL_SECONDS - 1);
    await expect(
      authService.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.14'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

    // At exactly 15m: lock expires and valid login succeeds.
    fakeRedis.advanceSeconds(1);
    const res = await authService.adminLogin(
      { email: admin.email, password: PASSWORD },
      '203.0.113.14',
    );
    expect(res.accessToken).toBe('access-token-123');
    expect(savedAudits[savedAudits.length - 1]!.action).toBe('admin login success');
  });

  it('clears previous failed attempts on successful login', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000015',
      email: 'reset@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    for (let i = 0; i < 4; i++) {
      await expect(
        authService.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.15'),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    }

    // 5th attempt is valid -> succeeds and clears counter.
    await authService.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.15');
    expect(fakeRedis.store.has(adminLoginAttemptsKey(admin.id))).toBe(false);

    // 4 new failures should NOT lock yet.
    for (let i = 0; i < 4; i++) {
      await expect(
        authService.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.15'),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    }
    expect(await lockoutService.isLocked(admin.id)).toBe(false);

    // 5th new failure locks.
    await expect(
      authService.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.15'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    expect(await lockoutService.isLocked(admin.id)).toBe(true);
  });

  it('shares lockout state across separate service instances connected to the same Redis', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000016',
      email: 'shared@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    const instanceA = createAuthService(fakeRedis as unknown as Redis).auth;
    const instanceB = createAuthService(fakeRedis as unknown as Redis).auth;

    for (let i = 0; i < 3; i++) {
      await expect(
        instanceA.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.16'),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    }
    for (let i = 0; i < 2; i++) {
      await expect(
        instanceB.adminLogin({ email: admin.email, password: WRONG_PASSWORD }, '203.0.113.16'),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    }

    // Both instances must now reject even the correct password.
    await expect(
      instanceA.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.16'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    await expect(
      instanceB.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.16'),
    ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
  });

  it('rejects a valid password if concurrent failures lock the account before success commits', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000017',
      email: 'race@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    for (let i = 0; i < 5; i++) {
      await lockoutService.recordFailure(admin.id);
    }

    await expect(lockoutService.clearIfNotLocked(admin.id)).resolves.toBe(false);
    await expect(lockoutService.isLocked(admin.id)).resolves.toBe(true);
  });

  it('fails closed with 503 when Redis is unavailable or errors', async () => {
    const admin = makeUser({
      id: '00000000-0000-4000-8000-000000000018',
      email: 'redis-down@example.org',
      role: 'admin',
      passwordHash,
    });
    userRecords.set(admin.id, admin);

    // Case 1: Redis not configured (null)
    const noRedisAuth = createAuthService(null).auth;
    await expect(
      noRedisAuth.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.18'),
    ).rejects.toThrow(ServiceUnavailableException);

    // Case 2: Redis not ready
    fakeRedis.status = 'reconnecting';
    await expect(
      authService.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.18'),
    ).rejects.toThrow(ServiceUnavailableException);

    // Case 3: Redis throws mid-operation
    fakeRedis.status = 'ready';
    fakeRedis.failNextWith = Object.assign(new Error('ECONNREFUSED redis://secret@host:6379'), {
      code: 'ECONNREFUSED',
    });
    await expect(
      authService.adminLogin({ email: admin.email, password: PASSWORD }, '203.0.113.18'),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(savedAudits).toHaveLength(3);
    expect(savedAudits.every((e) => e.action === 'admin login failed')).toBe(true);
    expect(JSON.stringify(savedAudits)).not.toContain(PASSWORD);
  });
});
