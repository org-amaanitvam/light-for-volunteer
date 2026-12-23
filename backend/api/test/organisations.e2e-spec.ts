import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Organisation } from '../src/database/entities/organisation.entity';
import { OrganisationDocument } from '../src/database/entities/organisation-document.entity';
import { OrganisationMember } from '../src/database/entities/organisation-member.entity';
import { OrganisationMemberRole } from '../src/database/enums/organisation-member-role.enum';
import { OrganisationMemberStatus } from '../src/database/enums/organisation-member-status.enum';
import { VerificationStatus } from '../src/database/enums/verification-status.enum';
import { OrganisationDocumentType } from '../src/database/enums/organisation-document-type.enum';
import { OrganisationDocumentStatus } from '../src/database/enums/organisation-document-status.enum';
import { User } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';
import { EmailService } from '../src/modules/email/email.service';

const PASSWORD = 'Sup3rSecret!pass';
const E2E_DATABASE_NAME = 'light_for_volunteer_test';
const rand = () => Math.random().toString(36).slice(2, 10);
const uniqueEmail = (label: string) => `${label}-${rand()}@e2e.test`;

describe('Organisations (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let dataSource: DataSource;
  let adminToken: string;
  const createdUserIds = new Set<string>();
  let capturedOtp: string | undefined;

  beforeAll(async () => {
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
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    app.getHttpAdapter().getInstance().set('trust proxy', true);
    await app.init();
    server = app.getHttpServer();
    dataSource = app.get(DataSource);

    const users = app.get(UsersService);
    const adminEmail = uniqueEmail('e2e-admin');
    const admin = await users.create({
      email: adminEmail,
      name: 'E2E Admin',
      passwordHash: await argon2.hash(PASSWORD),
      role: 'admin',
    });
    createdUserIds.add(admin.id);
    capturedOtp = undefined;
const adminTestIp = '10.0.0.250';

await request(server)
  .post('/api/auth/login')
  .set('x-forwarded-for', adminTestIp)
  .send({ email: adminEmail, password: PASSWORD })
  .expect(200);

const adminOtp = capturedOtp;

if (!adminOtp) {
  throw new Error('Admin login OTP was not captured');
}

const adminLogin = await request(server)
  .post('/api/auth/login/verify-otp')
  .set('x-forwarded-for', adminTestIp)
  .send({
    email: adminEmail,
    password: PASSWORD,
    code: adminOtp,
  })
  .expect(200);

  adminToken = adminLogin.body.accessToken as string;
  });

  afterAll(async () => {
    try {
      if (
        dataSource?.isInitialized &&
        dataSource.options.type === 'postgres' &&
        process.env.NODE_ENV === 'test' &&
        process.env.DATABASE_NAME === E2E_DATABASE_NAME &&
        typeof dataSource.options.database === 'string' &&
        dataSource.options.database === E2E_DATABASE_NAME &&
        createdUserIds.size > 0
      ) {
        await dataSource.transaction(async (manager) => {
          const ownerMemberships = await manager
            .getRepository(OrganisationMember)
            .find({
              where: {
                user: { id: In([...createdUserIds]) },
                role: OrganisationMemberRole.OWNER,
              },
              relations: { organisation: true },
            });
          const organisationIds = [
            ...new Set(ownerMemberships.map(({ organisation }) => organisation.id)),
          ];

          if (organisationIds.length > 0) {
            await manager.getRepository(Organisation).delete(organisationIds);
          }
          await manager.getRepository(User).delete([...createdUserIds]);
        });
      }
    } finally {
      await app?.close();
    }
  });

  let testIpCounter = 1;

const verifyRegistrationOtp = async (email: string) => {
  capturedOtp = undefined;
  const testIp = `10.0.0.${testIpCounter++}`;

  await request(server)
    .post('/api/otp/send')
    .set('x-forwarded-for', testIp)
    .send({ email, purpose: 'registration' })
    .expect(200);

  const code = capturedOtp;

  if (!code) {
    throw new Error('Test OTP was not captured');
  }

  await request(server)
    .post('/api/otp/verify')
    .set('x-forwarded-for', testIp)
    .send({ email, code, purpose: 'registration' })
    .expect(200);
};

  const signup = async (
  label: string,
  role: 'volunteer' | 'organisation' = 'volunteer',
) => {
  const email = uniqueEmail(label);

  await verifyRegistrationOtp(email);

  const response = await request(server)
    .post('/api/auth/signup')
    .send({
      name: `E2E ${label}`,
      email,
      password: PASSWORD,
      role,
    })
    .expect(201);

  const userId = response.body.user.id as string;
  createdUserIds.add(userId);

  return {
    token: response.body.accessToken as string,
    userId,
  };
};

  const asUser = (token: string) => ({ Authorization: `Bearer ${token}` });

  const createOrganisation = (
    token: string,
    orgName = 'E2E Community Organisation',
    registrationType?: string,
  ) =>
    request(server)
      .post('/api/organisations')
      .set(asUser(token))
      .send({ orgName, registrationType });

  const addMembership = (
    organisationId: string,
    userId: string,
    role: OrganisationMemberRole,
    status: OrganisationMemberStatus,
  ) =>
    dataSource.getRepository(OrganisationMember).save(
      dataSource.getRepository(OrganisationMember).create({
        organisation: { id: organisationId },
        user: { id: userId },
        role,
        status,
      }),
    );

  describe('POST /api/organisations', () => {
    it('creates an organisation as pending and rejects a duplicate', async () => {
      const owner = await signup('create-org', 'organisation');

      const created = await createOrganisation(owner.token).expect(201);
      const membership = await dataSource.getRepository(OrganisationMember).findOne({
        where: {
          organisation: { id: created.body.id },
          user: { id: owner.userId },
        },
      });
      expect(membership).toMatchObject({
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
        jobTitle: null,
      });

      expect(created.body).toMatchObject({
        id: expect.any(String),
        orgName: 'E2E Community Organisation',
        about: null,
        website: null,
        registrationType: null,
        registrationId: null,
        verificationDocUrl: null,
        verificationStatus: 'pending',
        ratingAvg: 0,
      });

      const duplicate = await createOrganisation(owner.token).expect(409);
      expect(duplicate.body.message).toMatch(/already exists/i);
    });

    it('requires the organisation role and a bearer token', async () => {
      const volunteer = await signup('cannot-create-org');

      await createOrganisation(volunteer.token).expect(403);
      await request(server)
        .post('/api/organisations')
        .send({ orgName: 'No token' })
        .expect(401);
    });

    it('rejects verificationStatus in the create body', async () => {
      const owner = await signup('cannot-set-status', 'organisation');

      await request(server)
        .post('/api/organisations')
        .set(asUser(owner.token))
        .send({ orgName: 'Status Override Attempt', verificationStatus: 'verified' })
        .expect(400);
    });
  });

  describe('GET /api/organisations/me', () => {
    it('returns 404 before creation and the organisation after creation', async () => {
      const owner = await signup('get-me', 'organisation');

      await request(server).get('/api/organisations/me').set(asUser(owner.token)).expect(404);
      const created = await createOrganisation(owner.token, 'My Organisation').expect(201);
      const response = await request(server)
        .get('/api/organisations/me')
        .set(asUser(owner.token))
        .expect(200);

      expect(response.body.id).toBe(created.body.id);
      expect(response.body.orgName).toBe('My Organisation');
      expect(response.body.verificationStatus).toBe('pending');
    });

    it('allows approved members and denies pending, rejected, and unaffiliated users', async () => {
      const owner = await signup('get-me-owner', 'organisation');
      const created = await createOrganisation(owner.token, 'Membership Access Organisation')
        .expect(201);
      const approvedMember = await signup('get-me-approved-member', 'organisation');
      const pendingMember = await signup('get-me-pending-member', 'organisation');
      const rejectedMember = await signup('get-me-rejected-member', 'organisation');
      const unaffiliatedUser = await signup('get-me-unaffiliated-user', 'organisation');

      await addMembership(
        created.body.id,
        approvedMember.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.APPROVED,
      );
      await addMembership(
        created.body.id,
        pendingMember.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.PENDING,
      );
      await addMembership(
        created.body.id,
        rejectedMember.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.REJECTED,
      );

      const memberResponse = await request(server)
        .get('/api/organisations/me')
        .set(asUser(approvedMember.token))
        .expect(200);
      expect(memberResponse.body.id).toBe(created.body.id);

      await request(server)
        .get('/api/organisations/me')
        .set(asUser(pendingMember.token))
        .expect(404);
      await request(server)
        .get('/api/organisations/me')
        .set(asUser(rejectedMember.token))
        .expect(404);
      await request(server)
        .get('/api/organisations/me')
        .set(asUser(unaffiliatedUser.token))
        .expect(404);
      await request(server).get('/api/organisations/me').expect(401);
    });
  });

  describe('PATCH /api/organisations/me', () => {
    it('updates editable details while pending without changing status', async () => {
      const owner = await signup('patch-pending', 'organisation');
      await createOrganisation(owner.token).expect(201);

      const response = await request(server)
        .patch('/api/organisations/me')
        .set(asUser(owner.token))
        .send({
          orgName: 'Updated Organisation',
          about: 'Supporting local communities.',
          website: 'https://example.org',
          registrationType: 'Trust',
          registrationId: 'REG-100',
          verificationDocUrl: 'https://example.org/verification.pdf',
        })
        .expect(200);

      expect(response.body).toMatchObject({
        orgName: 'Updated Organisation',
        about: 'Supporting local communities.',
        website: 'https://example.org',
        registrationType: 'Trust',
        registrationId: 'REG-100',
        verificationDocUrl: 'https://example.org/verification.pdf',
        verificationStatus: 'pending',
      });
    });

    it('blocks verified registration changes but allows other fields', async () => {
      const owner = await signup('patch-verified', 'organisation');
      const created = await createOrganisation(owner.token).expect(201);
      await dataSource
        .getRepository(Organisation)
        .update(created.body.id, { verification_status: VerificationStatus.VERIFIED });

      const blocked = await request(server)
        .patch('/api/organisations/me')
        .set(asUser(owner.token))
        .send({ registrationId: 'REG-CHANGED' })
        .expect(409);
      expect(blocked.body.message).toMatch(/contact admin/i);

      const allowed = await request(server)
        .patch('/api/organisations/me')
        .set(asUser(owner.token))
        .send({ about: 'An ordinary profile edit.' })
        .expect(200);
      expect(allowed.body.about).toBe('An ordinary profile edit.');
      expect(allowed.body.verificationStatus).toBe('verified');
    });

    it('rejects non-owner updates and client attempts to change verification status', async () => {
      const owner = await signup('patch-owner-only', 'organisation');
      const created = await createOrganisation(owner.token).expect(201);
      const member = await signup('patch-non-owner', 'organisation');
      await addMembership(
        created.body.id,
        member.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.APPROVED,
      );

      await request(server)
        .patch('/api/organisations/me')
        .set(asUser(member.token))
        .send({ about: 'Unauthorised edit' })
        .expect(404);
      await request(server)
        .patch('/api/organisations/me')
        .set(asUser(owner.token))
        .send({ verificationStatus: 'verified' })
        .expect(400);

      const unchanged = await request(server)
        .get('/api/organisations/me')
        .set(asUser(owner.token))
        .expect(200);
      expect(unchanged.body.verificationStatus).toBe('pending');
      await request(server)
        .patch('/api/organisations/me')
        .send({ about: 'Unauthenticated edit' })
        .expect(401);
    });
  });

  describe('POST /api/organisations/me/resubmit', () => {
    it('moves rejected organisations back to pending only', async () => {
      const owner = await signup('resubmit', 'organisation');
      const created = await createOrganisation(
        owner.token,
        'E2E Community Organisation',
        'Other',
      ).expect(201);
      const organisations = dataSource.getRepository(Organisation);

      await dataSource.getRepository(OrganisationDocument).save({
        organisation: { id: created.body.id },
        documentType: OrganisationDocumentType.REGISTRATION_CERTIFICATE,
        fileKey: `verification-documents/${owner.userId}/${rand()}-${rand()}.pdf`,
        storageProvider: 'r2',
        originalFileName: 'registration.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        status: OrganisationDocumentStatus.PENDING,
        isRequired: true,
        rejectionReason: null,
        uploadedBy: { id: owner.userId },
        uploadedByMembership: null,
        reviewedBy: null,
        reviewedAt: null,
      });

      await organisations.update(created.body.id, {
        verification_status: VerificationStatus.REJECTED,
      });
      const resubmitted = await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(owner.token))
        .expect(200);
      expect(resubmitted.body.verificationStatus).toBe('pending');

      await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(owner.token))
        .expect(409);

      await organisations.update(created.body.id, {
        verification_status: VerificationStatus.VERIFIED,
      });
      await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(owner.token))
        .expect(409);
    });

    it('rejects resubmission when required documents are missing', async () => {
      const owner = await signup('resubmit-missing-documents', 'organisation');
      const created = await createOrganisation(
        owner.token,
        'Missing Documents Organisation',
        'Other',
      ).expect(201);
      await dataSource.getRepository(Organisation).update(created.body.id, {
        verification_status: VerificationStatus.REJECTED,
      });

      const response = await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(owner.token))
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'Missing required organisation documents: registration_certificate',
        error: 'Bad Request',
      });
    });

    it('does not allow non-owners or unauthenticated users to resubmit', async () => {
      const owner = await signup('resubmit-owner-only', 'organisation');
      const created = await createOrganisation(owner.token, 'Resubmit Owner Only', 'Other')
        .expect(201);
      await dataSource.getRepository(Organisation).update(created.body.id, {
        verification_status: VerificationStatus.REJECTED,
      });

      const member = await signup('resubmit-non-owner', 'organisation');
      const unaffiliatedUser = await signup('resubmit-unaffiliated', 'organisation');
      await addMembership(
        created.body.id,
        member.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.APPROVED,
      );

      await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(member.token))
        .expect(404);
      await request(server)
        .post('/api/organisations/me/resubmit')
        .set(asUser(unaffiliatedUser.token))
        .expect(404);
      await request(server).post('/api/organisations/me/resubmit').expect(401);
    });
  });

  describe('GET /api/organisations/:id', () => {
    it('hides pending organisations from others and exposes verified public fields only', async () => {
      const owner = await signup('public-org-owner', 'organisation');
      const viewer = await signup('public-org-viewer');
      const created = await createOrganisation(owner.token, 'Public Organisation').expect(201);

      await request(server)
        .get(`/api/organisations/${created.body.id}`)
        .set(asUser(viewer.token))
        .expect(404);

      const ownerView = await request(server)
        .get(`/api/organisations/${created.body.id}`)
        .set(asUser(owner.token))
        .expect(200);
      expect(ownerView.body.registrationId).toBeNull();

      await request(server)
        .get(`/api/organisations/${created.body.id}`)
        .set(asUser(adminToken))
        .expect(200);

      await dataSource.getRepository(Organisation).update(created.body.id, {
        verification_status: VerificationStatus.VERIFIED,
        registration_id: 'PRIVATE-REG-123',
        verification_doc_url: 'https://example.org/private-document.pdf',
      });

      const publicView = await request(server)
        .get(`/api/organisations/${created.body.id}`)
        .set(asUser(viewer.token))
        .expect(200);
      expect(publicView.body).toMatchObject({
        id: created.body.id,
        orgName: 'Public Organisation',
        verificationStatus: 'verified',
      });
      expect(publicView.body).not.toHaveProperty('registrationId');
      expect(publicView.body).not.toHaveProperty('verificationDocUrl');
    });

    it('does not let membership in one organisation authorize access to another private organisation', async () => {
      const firstOwner = await signup('cross-org-first-owner', 'organisation');
      const firstOrganisation = await createOrganisation(
        firstOwner.token,
        'First Private Organisation',
      ).expect(201);
      const member = await signup('cross-org-member', 'organisation');
      await addMembership(
        firstOrganisation.body.id,
        member.userId,
        OrganisationMemberRole.VIEWER,
        OrganisationMemberStatus.APPROVED,
      );

      const secondOwner = await signup('cross-org-second-owner', 'organisation');
      const secondOrganisation = await createOrganisation(
        secondOwner.token,
        'Second Private Organisation',
      ).expect(201);

      const memberOrganisation = await request(server)
        .get('/api/organisations/me')
        .set(asUser(member.token))
        .expect(200);
      expect(memberOrganisation.body.id).toBe(firstOrganisation.body.id);

      await request(server)
        .get(`/api/organisations/${secondOrganisation.body.id}`)
        .set(asUser(member.token))
        .expect(404);
    });
  });
});
