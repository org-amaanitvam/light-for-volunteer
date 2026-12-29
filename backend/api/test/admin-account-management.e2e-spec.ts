import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuditLog } from '../src/database/entities/audit-log.entity';
import { AuthService } from '../src/modules/auth/services/auth.service';
import { UsersService } from '../src/modules/users/users.service';

const PASSWORD = 'AdminPassword!123';
const NEW_PASSWORD = 'UpdatedAdminPass!456';
const uniqueEmail = (label: string) =>
  `${label}-${Math.random().toString(36).slice(2, 10)}@e2e.test`;

describe('Admin account management (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let users: UsersService;
  let auth: AuthService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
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
    auth = app.get(AuthService);
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    await app?.close();
  });

  const createAdmin = async (label: string, password = PASSWORD) =>
    users.create({
      name: 'E2E Administrator',
      email: uniqueEmail(label),
      passwordHash: await argon2.hash(password),
      role: 'admin',
    });

  describe('POST /api/admin/admins', () => {
    it('creates an admin with a hashed temporary password and writes an audit record', async () => {
      const actor = await createAdmin('admin-creator');
      const session = await auth.completeLogin(actor);
      const email = uniqueEmail('new-admin').toUpperCase();
      const temporaryPassword = 'TemporaryAdmin!987';

      const response = await request(server)
        .post('/api/admin/admins')
        .set('Authorization', `Bearer ${session.accessToken}`)
        .send({ name: ' New Admin ', email, temporaryPassword })
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'New Admin',
        email: email.toLowerCase(),
        role: 'admin',
      });
      expect(response.body).not.toHaveProperty('passwordHash');
      expect(JSON.stringify(response.body)).not.toContain(temporaryPassword);

      const created = await users.findByEmail(email);
      expect(created?.role).toBe('admin');
      expect(created?.passwordHash).not.toBe(temporaryPassword);
      expect(await argon2.verify(created!.passwordHash!, temporaryPassword)).toBe(true);

      const audit = await dataSource.getRepository(AuditLog).findOne({
        relations: { admin: true },
        where: {
          action: 'ADMIN_CREATED',
          entity_type: 'admin',
          entity_id: response.body.id,
        },
      });
      expect(audit?.admin?.id).toBe(actor.id);
      expect(audit?.details).toEqual({ name: 'New Admin', email: email.toLowerCase() });
      expect(JSON.stringify(audit?.details)).not.toContain(temporaryPassword);
    });

    it('requires an administrator and rejects duplicate email addresses', async () => {
      const actor = await createAdmin('duplicate-admin');
      const actorSession = await auth.completeLogin(actor);
      const volunteer = await users.create({
        name: 'E2E Volunteer',
        email: uniqueEmail('admin-route-volunteer'),
        passwordHash: await argon2.hash(PASSWORD),
        role: 'volunteer',
      });
      const volunteerSession = await auth.completeLogin(volunteer);
      const body = {
        name: 'Another Admin',
        email: actor.email,
        temporaryPassword: 'TemporaryAdmin!987',
      };

      await request(server).post('/api/admin/admins').send(body).expect(401);
      await request(server)
        .post('/api/admin/admins')
        .set('Authorization', `Bearer ${volunteerSession.accessToken}`)
        .send(body)
        .expect(403);
      await request(server)
        .post('/api/admin/admins')
        .set('Authorization', `Bearer ${actorSession.accessToken}`)
        .send(body)
        .expect(409);
    });
  });

  describe('PATCH /api/auth/admin/password', () => {
    it('requires the old password and keeps only the current session refreshable', async () => {
      const admin = await createAdmin('password-change');
      const otherSession = await auth.completeLogin(admin);
      const currentSession = await auth.completeLogin(admin);

      const response = await request(server)
        .patch('/api/auth/admin/password')
        .set('Authorization', `Bearer ${currentSession.accessToken}`)
        .send({ oldPassword: PASSWORD, newPassword: NEW_PASSWORD })
        .expect(200);

      expect(response.body).toEqual({ message: 'Password updated successfully' });
      await auth.verifyCredentials({ email: admin.email, password: NEW_PASSWORD });
      await expect(
        auth.verifyCredentials({ email: admin.email, password: PASSWORD }),
      ).rejects.toThrow();

      const refreshedCurrentSession = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: currentSession.refreshToken })
        .expect(200);
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: otherSession.refreshToken })
        .expect(401);
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: refreshedCurrentSession.body.refreshToken })
        .expect(200);
    });

    it('rejects an incorrect old password without changing the account password', async () => {
      const admin = await createAdmin('password-wrong-old');
      const session = await auth.completeLogin(admin);

      await request(server)
        .patch('/api/auth/admin/password')
        .set('Authorization', `Bearer ${session.accessToken}`)
        .send({ oldPassword: 'incorrect-password', newPassword: NEW_PASSWORD })
        .expect(401);

      await auth.verifyCredentials({ email: admin.email, password: PASSWORD });
      await expect(
        auth.verifyCredentials({ email: admin.email, password: NEW_PASSWORD }),
      ).rejects.toThrow();
    });
  });
});
