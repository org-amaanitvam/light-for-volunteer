import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import request from 'supertest';
import type { Repository } from 'typeorm';
import type Redis from 'ioredis';
import { AppModule } from '../src/app.module';
import { AuditLog } from '../src/database/entities/audit-log.entity';
import {
  ADMIN_LOGIN_LOCK_TTL_SECONDS,
  AdminLoginLockoutService,
  adminLoginAttemptsKey,
  adminLoginLockKey,
} from '../src/modules/auth/services/admin-login-lockout.service';
import { ExchangeService } from '../src/modules/auth/services/exchange.service';
import { REDIS_CLIENT } from '../src/modules/auth/services/session.store';
import { EmailService } from '../src/modules/email/email.service';
import { UsersService } from '../src/modules/users/users.service';

const PASSWORD = 'Sup3rSecret!pass';
const rand = () => Math.random().toString(36).slice(2, 10);
const uniqueEmail = (label: string) => `${label}-${rand()}@e2e.test`;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const GRACE_MS = 2000; // REFRESH_GRACE_SECONDS=2 (test/setup-env.ts)

describe('Auth & RBAC (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let users: UsersService;
  let exchange: ExchangeService;
  let auditLogs: Repository<AuditLog>;
  let redis: Redis | null;
  let testOtp: {
    get: () => string | undefined;
    reset: () => void;
  };

  beforeAll(async () => {
    let capturedOtp: string | undefined;

    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    moduleBuilder.overrideProvider(EmailService).useValue({
      sendEmail: async (params: { text: string }) => {
        const match = params.text.match(/\b\d{6}\b/);

        if (!match) {
          throw new Error('OTP not found in test email');
        }

        capturedOtp = match[0];
      },
    });

    const moduleRef = await moduleBuilder.compile();

    app = moduleRef.createNestApplication();
    app.getHttpAdapter().getInstance().set('trust proxy', true);
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    server = app.getHttpServer();
    users = app.get(UsersService);
    exchange = app.get(ExchangeService);
    auditLogs = app.get<Repository<AuditLog>>(getRepositoryToken(AuditLog));
    redis = app.get<Redis | null>(REDIS_CLIENT);

    if (redis && redis.status !== 'ready') {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Redis did not become ready in time')), 5000);
        redis!.once('ready', () => {
          clearTimeout(timer);
          resolve();
        });
        redis!.once('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    }

    // Store the captured OTP for E2E registration tests.
    testOtp = {
      get: () => capturedOtp,
      reset: () => {
        capturedOtp = undefined;
      },
    };
  });

  afterAll(async () => {
    await app?.close();
  });

  let testIpCounter = 1;

  const verifyRegistrationOtp = async (email: string) => {
    testOtp.reset();

    const testIp = `10.0.0.${testIpCounter++}`;

    await request(server)
      .post('/api/otp/send')
      .set('x-forwarded-for', testIp)
      .send({
        email,
        purpose: 'registration',
      })
      .expect(200);

    const code = testOtp.get();

    if (!code) {
      throw new Error('Test OTP was not captured');
    }

    await request(server)
      .post('/api/otp/verify')
      .set('x-forwarded-for', testIp)
      .send({
        email,
        code,
        purpose: 'registration',
      })
      .expect(200);
  };

  const signup = async (
    label: string,
    extra: Record<string, unknown> = {},
    expectedStatus = 201,
  ) => {
    const email = uniqueEmail(label);

    await verifyRegistrationOtp(email);

    return request(server)
      .post('/api/auth/signup')
      .send({
        name: 'E2E User',
        email,
        password: PASSWORD,
        ...extra,
      })
      .expect(expectedStatus);
  };

  const login = async (email: string) => {
    testOtp.reset();

    const testIp = `10.0.0.${testIpCounter++}`;

    await request(server)
      .post('/api/auth/login')
      .set('x-forwarded-for', testIp)
      .send({
        email,
        password: PASSWORD,
      })
      .expect(200);

    const code = testOtp.get();

    if (!code) {
      throw new Error('Login OTP was not captured');
    }

    return request(server)
      .post('/api/auth/login/verify-otp')
      .set('x-forwarded-for', testIp)
      .send({
        email,
        password: PASSWORD,
        code,
      });
  };

  describe('POST /api/auth/signup', () => {
    it('creates a volunteer and returns a token pair + sanitized user', async () => {
      const email = uniqueEmail('signup');
      await verifyRegistrationOtp(email);
      const res = await request(server)
        .post('/api/auth/signup')
        .send({ name: 'E2E Volunteer', email, password: PASSWORD })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.email).toBe(email);
      expect(res.body.user.role).toBe('volunteer');
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('refreshTokenHash');
    });

    it('accepts an explicit self-assignable role', async () => {
      const res = await signup('org', { role: 'organisation' });
      expect(res.body.user.role).toBe('organisation');
    });

    it('rejects duplicate email with 409', async () => {
      const email = uniqueEmail('duplicate');

      // First signup: OTP verify karke account create karo
      await verifyRegistrationOtp(email);

      await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Bob', email, password: PASSWORD })
        .expect(201);

      // Second signup: fresh OTP verify karo
      await verifyRegistrationOtp(email);

      const res = await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Bob', email, password: PASSWORD })
        .expect(409);

      expect(res.body.message).toMatch(/already exists/i);
    });

    it('rejects admin self-signup with 403', async () => {
      const res = await signup('evil', { role: 'admin' }, 403);
      expect(res.body.message).toMatch(/internally/i);
    });

    it('rejects a short password with 400', async () => {
      await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Short', email: uniqueEmail('short'), password: '123' })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials', async () => {
      const email = uniqueEmail('login');
      await verifyRegistrationOtp(email);
      await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Leo', email, password: PASSWORD })
        .expect(201);
      const res = await login(email);
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeTruthy();
      expect(res.body.refreshToken).toBeTruthy();
    });

    it('rejects wrong password with 401', async () => {
      const email = uniqueEmail('badpw');
      await verifyRegistrationOtp(email);
      await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Bob', email, password: PASSWORD })
        .expect(201);
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email, password: 'wrong-password' })
        .expect(401);
      expect(res.body.message).toMatch(/invalid email or password/i);
    });

    it('rejects unknown email with 401 (same message)', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({
          email: uniqueEmail('ghost'),
          password: PASSWORD,
        })
        .expect(401);
      expect(res.body.message).toMatch(/invalid email or password/i);
    });
  });

  describe('POST /api/auth/admin/login', () => {
    const createdAdminIds: string[] = [];

    const createAdmin = async (label = 'admin-login') => {
      const email = uniqueEmail(label);
      const created = await users.create({
        email,
        name: 'E2E Admin',
        passwordHash: await argon2.hash(PASSWORD),
        role: 'admin',
      });
      createdAdminIds.push(created.id);
      return { email, id: created.id };
    };

    const findAuditLogsForEmail = async (email: string) => {
      const all = await auditLogs.find({ relations: { admin: true } });
      return all.filter((entry) => entry.details?.email === email);
    };

    afterAll(async () => {
      if (redis && redis.status === 'ready' && createdAdminIds.length > 0) {
        const keys = createdAdminIds.flatMap((id) => [
          adminLoginAttemptsKey(id),
          adminLoginLockKey(id),
        ]);
        await redis.del(...keys);
      }
    });

    it('rejects extra fields so only email and password are accepted', async () => {
      const { email } = await createAdmin('admin-extra-fields');
      await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', `10.0.1.${testIpCounter++}`)
        .send({ email, password: PASSWORD, role: 'admin' })
        .expect(400);
    });

    it('logs in an admin with valid credentials, returns tokens, and writes audit log without password', async () => {
      const { email, id } = await createAdmin('admin-ok');
      const testIp = `10.0.1.${testIpCounter++}`;

      const res = await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', testIp)
        .send({ email, password: PASSWORD })
        .expect(200);

      expect(res.body.accessToken).toBeTruthy();
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.user.email).toBe(email);
      expect(res.body.user.role).toBe('admin');
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('refreshTokenHash');

      const entries = await findAuditLogsForEmail(email);
      expect(entries).toHaveLength(1);
      const entry = entries[0]!;
      expect(entry.action).toBe('admin login success');
      expect(entry.entity_type).toBe('admin');
      expect(entry.entity_id).toBe(id);
      expect(entry.admin?.id).toBe(id);
      expect(entry.details.ip).toBe(testIp);
      expect(typeof entry.details.timestamp).toBe('string');
      expect(entry.created_at).toBeInstanceOf(Date);
      expect(JSON.stringify(entry)).not.toContain(PASSWORD);
    });

    it('rejects a wrong password with 401 "Invalid credentials" and writes failed audit log without password', async () => {
      const { email, id } = await createAdmin('admin-badpw');
      const testIp = `10.0.1.${testIpCounter++}`;
      const wrongPassword = 'wrong-password-123';

      const res = await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', testIp)
        .send({ email, password: wrongPassword })
        .expect(401);

      expect(res.body.message).toBe('Invalid credentials');

      if (redis) {
        const storedValue = await redis.get(adminLoginAttemptsKey(id));
        expect(storedValue).toBe('1');
        expect(storedValue).not.toContain(wrongPassword);
        const ttl = await redis.ttl(adminLoginAttemptsKey(id));
        expect(ttl).toBeGreaterThan(0);
        expect(ttl).toBeLessThanOrEqual(ADMIN_LOGIN_LOCK_TTL_SECONDS);
      }

      const entries = await findAuditLogsForEmail(email);
      expect(entries).toHaveLength(1);
      const entry = entries[0]!;
      expect(entry.action).toBe('admin login failed');
      expect(entry.entity_type).toBe('admin');
      expect(entry.entity_id).toBe(id);
      expect(entry.admin?.id).toBe(id);
      expect(entry.details.ip).toBe(testIp);
      expect(typeof entry.details.timestamp).toBe('string');
      expect(JSON.stringify(entry)).not.toContain(wrongPassword);
    });

    it('rejects a volunteer or organisation with the same 401 "Invalid credentials" message', async () => {
      const vol = await signup('admin-vol');
      const org = await signup('admin-org', { role: 'organisation' });
      const volIp = `10.0.1.${testIpCounter++}`;
      const orgIp = `10.0.1.${testIpCounter++}`;

      const volRes = await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', volIp)
        .send({ email: vol.body.user.email, password: PASSWORD })
        .expect(401);
      expect(volRes.body.message).toBe('Invalid credentials');

      const volEntries = await findAuditLogsForEmail(vol.body.user.email);
      expect(volEntries).toHaveLength(1);
      expect(volEntries[0]!.action).toBe('admin login failed');
      expect(volEntries[0]!.admin).toBeNull();
      expect(volEntries[0]!.entity_id).toBe(vol.body.user.id);
      expect(volEntries[0]!.details.ip).toBe(volIp);
      expect(JSON.stringify(volEntries[0])).not.toContain(PASSWORD);

      const orgRes = await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', orgIp)
        .send({ email: org.body.user.email, password: PASSWORD })
        .expect(401);
      expect(orgRes.body.message).toBe('Invalid credentials');

      const orgEntries = await findAuditLogsForEmail(org.body.user.email);
      expect(orgEntries).toHaveLength(1);
      expect(orgEntries[0]!.action).toBe('admin login failed');
      expect(orgEntries[0]!.admin).toBeNull();
      expect(orgEntries[0]!.entity_id).toBe(org.body.user.id);
      expect(orgEntries[0]!.details.ip).toBe(orgIp);
      expect(JSON.stringify(orgEntries[0])).not.toContain(PASSWORD);
    });

    it('locks the admin account in Redis for 15 minutes after 5 wrong passwords and clears after expiry/success', async () => {
      const { email, id } = await createAdmin('admin-lock');

      for (let i = 0; i < 5; i++) {
        const failRes = await request(server)
          .post('/api/auth/admin/login')
          .set('x-forwarded-for', `10.0.1.${testIpCounter++}`)
          .send({ email, password: 'wrong-password' })
          .expect(401);
        expect(failRes.body.message).toBe('Invalid credentials');
      }

      if (redis) {
        expect(await redis.exists(adminLoginLockKey(id))).toBe(1);
        expect(await redis.exists(adminLoginAttemptsKey(id))).toBe(0);
        const ttl = await redis.ttl(adminLoginLockKey(id));
        expect(ttl).toBeGreaterThan(ADMIN_LOGIN_LOCK_TTL_SECONDS - 10);
        expect(ttl).toBeLessThanOrEqual(ADMIN_LOGIN_LOCK_TTL_SECONDS);
      }

      // 6th attempt with the CORRECT password must still be rejected while locked.
      const lockedIp = `10.0.1.${testIpCounter++}`;
      const lockedRes = await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', lockedIp)
        .send({ email, password: PASSWORD })
        .expect(401);

      expect(lockedRes.body.message).toBe('Invalid credentials');

      // Shared across separate service instances connected to the same Redis.
      const secondInstance = new AdminLoginLockoutService(redis);
      await expect(secondInstance.isLocked(id)).resolves.toBe(true);

      const entries = await findAuditLogsForEmail(email);
      expect(entries).toHaveLength(6);
      expect(entries.every((e) => e.action === 'admin login failed')).toBe(true);
      expect(entries.some((e) => e.details.ip === lockedIp && e.admin?.id === id)).toBe(true);
      expect(JSON.stringify(entries)).not.toContain(PASSWORD);
      expect(JSON.stringify(entries)).not.toContain('wrong-password');

      // Simulate lockout TTL expiry in Redis (real 15-minute expiry verified without waiting 15m).
      if (redis) {
        await redis.del(adminLoginLockKey(id));
        const unlockedRes = await request(server)
          .post('/api/auth/admin/login')
          .set('x-forwarded-for', `10.0.1.${testIpCounter++}`)
          .send({ email, password: PASSWORD })
          .expect(200);
        expect(unlockedRes.body.accessToken).toBeTruthy();
      }
    });

    it('clears previous failed attempts on successful login', async () => {
      const { email, id } = await createAdmin('admin-clear');

      for (let i = 0; i < 4; i++) {
        await request(server)
          .post('/api/auth/admin/login')
          .set('x-forwarded-for', `10.0.1.${testIpCounter++}`)
          .send({ email, password: 'wrong-password' })
          .expect(401);
      }

      await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', `10.0.1.${testIpCounter++}`)
        .send({ email, password: PASSWORD })
        .expect(200);

      if (redis) {
        expect(await redis.exists(adminLoginAttemptsKey(id))).toBe(0);
        expect(await redis.exists(adminLoginLockKey(id))).toBe(0);
      }
    });

    it('enforces the 5-attempt lockout atomically under concurrent failed requests', async () => {
      const { email, id } = await createAdmin('admin-concurrent');

      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, idx) =>
          request(server)
            .post('/api/auth/admin/login')
            .set('x-forwarded-for', `10.0.2.${idx + 1}`)
            .send({ email, password: 'wrong-password' }),
        ),
      );

      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body.message).toBe('Invalid credentials');
      }

      if (redis) {
        expect(await redis.exists(adminLoginLockKey(id))).toBe(1);
        expect(await redis.exists(adminLoginAttemptsKey(id))).toBe(0);
      }

      await request(server)
        .post('/api/auth/admin/login')
        .set('x-forwarded-for', `10.0.2.50`)
        .send({ email, password: PASSWORD })
        .expect(401);
    });

    it('keeps lockout active across a full API restart (new NestJS app instance)', async () => {
      const { email, id } = await createAdmin('admin-restart');

      for (let i = 0; i < 5; i++) {
        await request(server)
          .post('/api/auth/admin/login')
          .set('x-forwarded-for', `10.0.3.${i + 1}`)
          .send({ email, password: 'wrong-password' })
          .expect(401);
      }

      // Boot a completely fresh NestJS application instance simulating an API restart.
      const restartedModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(EmailService)
        .useValue({ sendEmail: async () => undefined })
        .compile();

      const restartedApp = restartedModule.createNestApplication();
      restartedApp.getHttpAdapter().getInstance().set('trust proxy', true);
      restartedApp.setGlobalPrefix('api');
      restartedApp.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          transform: true,
          forbidNonWhitelisted: true,
        }),
      );
      await restartedApp.init();

      const restartedRedis = restartedApp.get<Redis | null>(REDIS_CLIENT);
      if (restartedRedis && restartedRedis.status !== 'ready') {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Restarted Redis did not become ready')), 5000);
          restartedRedis.once('ready', () => {
            clearTimeout(timer);
            resolve();
          });
          restartedRedis.once('error', (err) => {
            clearTimeout(timer);
            reject(err);
          });
        });
      }

      try {
        const res = await request(restartedApp.getHttpServer())
          .post('/api/auth/admin/login')
          .set('x-forwarded-for', '10.0.3.99')
          .send({ email, password: PASSWORD })
          .expect(401);
        expect(res.body.message).toBe('Invalid credentials');

        if (restartedRedis) {
          expect(await restartedRedis.exists(adminLoginLockKey(id))).toBe(1);
        }
      } finally {
        await restartedApp.close();
      }
    });
  });

  describe('GET /api/auth/me', () => {
    it('401 without a bearer token', async () => {
      await request(server).get('/api/auth/me').expect(401);
    });

    it('200 with a bearer token, returning the profile', async () => {
      const email = uniqueEmail('me');
      await verifyRegistrationOtp(email);
      const created = await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Me User', email, password: PASSWORD })
        .expect(201);
      const res = await request(server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${created.body.accessToken}`)
        .expect(200);
      expect(res.body.email).toBe(email);
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('401 for a garbage token', async () => {
      await request(server)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.token')
        .expect(401);
    });
  });

  describe('refresh rotation, grace replay and reuse detection', () => {
    it('rotates, returns the same pair within grace, and revokes ALL sessions on stale replay', async () => {
      const email = uniqueEmail('rotate');
      await verifyRegistrationOtp(email);
      const sessionA = await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Alice', email, password: PASSWORD })
        .expect(201);
      const sessionB = await login(email);
      expect(sessionB.status).toBe(200);

      // Rotation of session A.
      const rotated = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: sessionA.body.refreshToken })
        .expect(200);
      expect(rotated.body.refreshToken).not.toBe(sessionA.body.refreshToken);

      // Second tab replaying the old token inside the grace window gets the
      // SAME pair (idempotent) instead of being logged out.
      const replay = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: sessionA.body.refreshToken })
        .expect(200);
      expect(replay.body.refreshToken).toBe(rotated.body.refreshToken);
      expect(replay.body.accessToken).toBe(rotated.body.accessToken);

      // Session B still healthy right after rotation.
      const rotatedB = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: sessionB.body.refreshToken })
        .expect(200);

      // Past the grace window the old token is a replay → 401 + revoke-all.
      await delay(GRACE_MS + 300);
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: sessionA.body.refreshToken })
        .expect(401);

      // Every other session of that user is dead now.
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: rotated.body.refreshToken })
        .expect(401);
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: rotatedB.body.refreshToken })
        .expect(401);
    });

    it('rejects a tampered token without killing other sessions', async () => {
      const email = uniqueEmail('tamper');
      await verifyRegistrationOtp(email);
      const session = await request(server)
        .post('/api/auth/signup')
        .send({ name: 'Trent', email, password: PASSWORD })
        .expect(201);
      const other = await login(email);
      expect(other.status).toBe(200);

      const token = session.body.refreshToken as string;
      const tampered = `${token.slice(0, token.length - 3)}xyz`;
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: tampered })
        .expect(401);

      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: other.body.refreshToken })
        .expect(200);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('revokes the session (204, then refresh fails)', async () => {
      const session = await signup('logout');
      await request(server)
        .post('/api/auth/logout')
        .send({ refreshToken: session.body.refreshToken })
        .expect(204);
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: session.body.refreshToken })
        .expect(401);
    });

    it('is idempotent for garbage tokens', async () => {
      await request(server)
        .post('/api/auth/logout')
        .send({ refreshToken: 'garbage-token-value-000' })
        .expect(204);
    });
  });

  describe('RBAC (@Roles)', () => {
    let volunteerToken: string;
    let adminToken: string;

    beforeAll(async () => {
      const volunteer = await signup('rbac-vol');
      volunteerToken = volunteer.body.accessToken;

      const adminEmail = uniqueEmail('rbac-admin');
      await users.create({
        email: adminEmail,
        name: 'E2E Admin',
        passwordHash: await argon2.hash(PASSWORD),
        role: 'admin',
      });
      const adminLogin = await login(adminEmail);
      expect(adminLogin.status).toBe(200);
      adminToken = adminLogin.body.accessToken;
    });

    it('401 without a token', async () => {
      await request(server).get('/api/auth/admin/ping').expect(401);
    });

    it('403 when a volunteer hits an admin-only route', async () => {
      const res = await request(server)
        .get('/api/auth/admin/ping')
        .set('Authorization', `Bearer ${volunteerToken}`)
        .expect(403);
      expect(res.body.message).toMatch(/not permitted/i);
    });

    it('200 for an admin', async () => {
      const res = await request(server)
        .get('/api/auth/admin/ping')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(res.body).toEqual({ ok: true, scope: 'admin' });
    });
  });

  describe('POST /api/auth/exchange (OAuth one-time codes)', () => {
    const provisionGoogleUser = async (label: string) =>
      users.create({
        email: uniqueEmail(label),
        name: 'Google User',
        role: 'volunteer',
        googleId: `gid-${rand()}`,
      });

    it('consumes a single-use code and returns a token pair', async () => {
      const user = await provisionGoogleUser('exch');
      const code = await exchange.issue(user.id);

      const res = await request(server)
        .post('/api/auth/exchange')
        .send({ code })
        .expect(200);
      expect(res.body.user.id).toBe(user.id);
      expect(res.body.accessToken).toBeTruthy();

      // Single use.
      await request(server).post('/api/auth/exchange').send({ code }).expect(401);
    });

    it('applies a one-time role choice while the account is provisional', async () => {
      const user = await provisionGoogleUser('exch-role');
      const code = await exchange.issue(user.id);

      const res = await request(server)
        .post('/api/auth/exchange')
        .send({ code, role: 'organisation' })
        .expect(200);
      expect(res.body.user.role).toBe('organisation');

      // Role is now locked: a second choice is refused.
      const secondCode = await exchange.issue(user.id);
      const denied = await request(server)
        .post('/api/auth/exchange')
        .send({ code: secondCode, role: 'mentor' })
        .expect(403);
      expect(denied.body.message).toMatch(/already been chosen/i);
    });

    it('rejects the admin role with 403', async () => {
      const user = await provisionGoogleUser('exch-admin');
      const code = await exchange.issue(user.id);
      const res = await request(server)
        .post('/api/auth/exchange')
        .send({ code, role: 'admin' })
        .expect(403);
      expect(res.body.message).toMatch(/internally/i);
    });

    it('rejects unknown or expired codes with 401', async () => {
      await request(server)
        .post('/api/auth/exchange')
        .send({ code: 'definitely-not-a-real-exchange-code' })
        .expect(401);
    });
  });

  describe('public surface', () => {
    it('serves feature-stub ping routes without auth', async () => {
      const res = await request(server).get('/api/volunteers/ping').expect(200);
      expect(res.body).toMatchObject({ module: 'volunteers', status: 'ok' });
    });

    it('returns 503 for Google OAuth until credentials are configured', async () => {
      await request(server).get('/api/auth/google').expect(503);
    });
  });
});