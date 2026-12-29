import { ReviewOrganisationMemberDto } from '../../dtos/organisation/review-organisation-member.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, type QueryDeepPartialEntity } from 'typeorm';
import { OrganisationMember } from '../../database/entities/organisation-member.entity';
import { Organisation } from '../../database/entities/organisation.entity';
import { Review } from '../../database/entities/review.entity';
import { OrganisationMemberRole } from '../../database/enums/organisation-member-role.enum';
import { OrganisationMemberStatus } from '../../database/enums/organisation-member-status.enum';
import { VerificationStatus } from '../../database/enums/verification-status.enum';
import { CreateOrganisationDto } from '../../dtos/organisation/create-organisation.dto';
import { UpdateOrganisationDto } from '../../dtos/organisation/update-organisation.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../../database/enums/notification-type.enum';
import { TransferOwnershipDto } from '../../dtos/organisation/transfer-ownership.dto';
import { User } from '../users/entities/user.entity';
import { OrganisationDocument } from '../../database/entities/organisation-document.entity';
import { OrganisationDocumentsService } from './organisation-documents.service';
import { OrganisationDocumentStatus } from '../../database/enums/organisation-document-status.enum';
import { OrganisationAccessService } from './organisation-access.service';
import { StorageService } from '../storage/storage.service';
import type { JwtAccessPayload } from '../auth/interfaces/jwt-payload.interface';

type OrganisationOwnerResponse = {
  id: string;
  orgName: string;
  about: string | null;
  website: string | null;
  logoUrl: string | null;
  registrationType: string | null;
  registrationId: string | null;
  verificationDocUrl: string | null;
  hasVerificationDocument: boolean;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  reviewCount: number;
};

type OrganisationPublicResponse = {
  id: string;
  orgName: string;
  about: string | null;
  website: string | null;
  logoUrl: string | null;
  registrationType: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  reviewCount: number;
};

type OrganisationChanges = {
  org_name?: string;
  about?: string | null;
  website?: string | null;
  logo_url?: string | null;
  registration_type?: string | null;
  registration_id?: string | null;
  verification_doc_url?: string | null;
};

/**
 * Organisation profiles can request verification, but only the Admin module
 * may set verified or rejected status. Resubmission returns rejected profiles
 * to pending.
 */
@Injectable()
export class OrganisationsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Organisation)
    private readonly organisations: Repository<Organisation>,
    @InjectRepository(OrganisationMember)
    private readonly members: Repository<OrganisationMember>,
    @InjectRepository(Review)
    private readonly reviews: Repository<Review>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(OrganisationDocument)
    private readonly organisationDocuments: Repository<OrganisationDocument>,
    private readonly organisationDocumentsService: OrganisationDocumentsService,
    private readonly organisationAccess: OrganisationAccessService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(
    userId: string,
    input: CreateOrganisationDto,
  ): Promise<OrganisationOwnerResponse> {
    const existing = await this.findByOwner(userId);
    if (existing) throw new ConflictException('Organisation profile already exists');

    const orgName = input.orgName.trim();
    if (!orgName) throw new BadRequestException('orgName must not be empty');
    this.assertVerificationDocumentOwner(userId, input.verificationDocUrl);
    this.assertOrganisationLogoOwner(userId, input.logoUrl);

    const organisation = this.organisations.create();
    organisation.org_name = orgName;
    if (input.about !== undefined) organisation.about = input.about;
    if (input.website !== undefined) organisation.website = input.website;
    if (input.logoUrl !== undefined) {
      organisation.logo_url = input.logoUrl;
    }
    if (input.registrationType !== undefined) {
      organisation.registration_type = input.registrationType;
    }
    if (input.registrationId !== undefined) {
      organisation.registration_id = input.registrationId;
    }
    if (input.verificationDocUrl !== undefined) {
      organisation.verification_doc_url = input.verificationDocUrl;
    }
    organisation.verification_status = VerificationStatus.PENDING;

    try {
      const saved = await this.organisations.save(organisation);
      await this.members.save(
        this.members.create({
          organisation: saved,
          user: { id: userId },
          role: OrganisationMemberRole.OWNER,
          status: OrganisationMemberStatus.APPROVED,
          decidedBy: { id: userId },
          decidedAt: new Date(),
        }),
      );
      return this.toOwnerResponse(saved, userId);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Organisation profile already exists');
      }
      throw error;
    }
  }

  async getMe(userId: string): Promise<OrganisationOwnerResponse> {
    const membership = await this.organisationAccess.findApprovedMembership(userId);
    if (!membership?.organisation) throw new NotFoundException('Organisation profile has not been created');
    const organisation = membership.organisation;
    const ownerMembership =
      await this.organisationAccess.findApprovedOwnerMembershipForOrganisation(
        organisation.id,
      );
    return this.toOwnerResponse(
      organisation,
      ownerMembership?.user?.id ?? membership.user?.id ?? userId,
    );
  }

  async getMyVerificationDocumentDownloadUrl(user: JwtAccessPayload) {
    const membership = await this.organisationAccess.requireApprovedMembership(
      user.sub,
    );
    const reference = membership.organisation.verification_doc_url;
    if (!reference) {
      throw new NotFoundException('Organisation verification document not found');
    }

    if (reference.startsWith('https://')) {
      return { downloadUrl: reference, expiresIn: null };
    }

    const uploaderId = reference.match(
      /^verification-documents\/([0-9a-f-]{36})\//i,
    )?.[1];
    if (!uploaderId) {
      throw new NotFoundException('Organisation verification document not found');
    }

    return this.storage.createOrganisationDocumentDownloadUrl(
      user,
      reference,
      uploaderId,
    );
  }

  async updateMe(
    userId: string,
    input: UpdateOrganisationDto,
  ): Promise<OrganisationOwnerResponse> {
    const organisation = await this.findByOwner(userId);
    if (!organisation) throw new NotFoundException('Organisation profile not found');
    this.assertVerificationDocumentOwner(userId, input.verificationDocUrl);

    const changes: OrganisationChanges = {};
    if (input.orgName !== undefined) {
      const orgName = typeof input.orgName === 'string' ? input.orgName.trim() : '';
      if (!orgName) throw new BadRequestException('orgName must not be empty');
      changes.org_name = orgName;
    }
    if (input.about !== undefined) changes.about = input.about;
    if (input.website !== undefined) changes.website = input.website;
    if (input.registrationType !== undefined) {
      changes.registration_type = input.registrationType;
    }
    if (input.registrationId !== undefined) changes.registration_id = input.registrationId;
    if (input.verificationDocUrl !== undefined) {
      changes.verification_doc_url = input.verificationDocUrl;
    }

    const registrationDetailsChanged =
      (input.registrationType !== undefined &&
        input.registrationType !== organisation.registration_type) ||
      (input.registrationId !== undefined &&
        input.registrationId !== organisation.registration_id) ||
      (input.verificationDocUrl !== undefined &&
        input.verificationDocUrl !== organisation.verification_doc_url);

    if (
      organisation.verification_status === VerificationStatus.VERIFIED &&
      registrationDetailsChanged
    ) {
      throw new ConflictException(
        'Contact admin to change verified registration details',
      );
    }

    if (Object.keys(changes).length > 0) {
      await this.organisations.update(
        organisation.id,
        changes as QueryDeepPartialEntity<Organisation>,
      );
    }

    const updated = await this.organisations.findOne({ where: { id: organisation.id } });
    if (!updated) throw new NotFoundException('Organisation profile not found');
    return this.toOwnerResponse(updated, userId);
  }

  async resubmit(userId: string): Promise<OrganisationOwnerResponse> {
    const organisation = await this.findByOwner(userId);
    if (!organisation) throw new NotFoundException('Organisation profile not found');
    if (organisation.verification_status !== VerificationStatus.REJECTED) {
      throw new ConflictException('Only rejected organisations can be resubmitted');
    }

    const documents = await this.organisationDocuments.find({
      where: { organisation: { id: organisation.id } },
    });
    this.organisationDocumentsService.validateCompleteness(
      organisation.registration_type,
      documents,
    );

    await this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Organisation,
        { id: organisation.id, verification_status: VerificationStatus.REJECTED },
        { verification_status: VerificationStatus.PENDING },
      );
      if (result.affected === 0) {
        throw new ConflictException('Only rejected organisations can be resubmitted');
      }

      await manager
        .getRepository(OrganisationDocument)
        .createQueryBuilder()
        .update()
        .set({
          status: OrganisationDocumentStatus.PENDING,
          rejectionReason: null,
        })
        .where('organisation_id = :organisationId', {
          organisationId: organisation.id,
        })
        .andWhere('status IN (:...statuses)', {
          statuses: [
            OrganisationDocumentStatus.REJECTED,
            OrganisationDocumentStatus.NEEDS_INFO,
          ],
        })
        .execute();
    });

    const updated = await this.organisations.findOne({ where: { id: organisation.id } });
    if (!updated) throw new NotFoundException('Organisation profile not found');
    return this.toOwnerResponse(updated, userId);
  }


  async getPendingRequests(organisationId: string, ownerId: string) {
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
    });

    if (!ownerMembership) throw new NotFoundException('Organisation not found');

    const pendingMembers = await this.members.find({
      where: {
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.PENDING,
      },
      relations: { user: true },
    });

    return pendingMembers.map((member) => ({
      membershipId: member.id,
      userId: member.user.id,
      name: member.user.name,
      email: member.user.email,
      jobTitle: member.jobTitle,
      status: member.status,
    }));
  }

  async getPublicOrganisations(): Promise<OrganisationPublicResponse[]> {
    const organisations = await this.organisations.find({
      where: { verification_status: VerificationStatus.VERIFIED },
      relations: { members: { user: true } },
      order: { org_name: 'ASC' },
    });

    return Promise.all(
      organisations.map((organisation) => {
        const ownerId = organisation.members?.find(
          (member) =>
            member.role === OrganisationMemberRole.OWNER &&
            member.status === OrganisationMemberStatus.APPROVED,
        )?.user?.id;

        if (!ownerId) {
          throw new NotFoundException('Verified organisation has no approved owner');
        }

        return this.toPublicResponse(organisation, ownerId);
      }),
    );
  }

  async requestMembership(organisationId: string, userId: string) {
    const organisation = await this.organisations.findOne({
      where: {
        id: organisationId,
        verification_status: VerificationStatus.VERIFIED,
      },
    });

    if (!organisation) throw new NotFoundException('Verified organisation not found');

    const existingMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: userId },
      },
    });

    if (existingMembership) throw new ConflictException('Membership already exists');

    const membership = this.members.create({
      organisation,
      user: { id: userId },
      role: OrganisationMemberRole.VIEWER,
      status: OrganisationMemberStatus.PENDING,
      decidedBy: null,
      decidedAt: null,
    });

    const saved = await this.members.save(membership);

    const owner = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: { user: true },
    });

    if (owner) {
      await this.notificationsService.create({
        userId: owner.user.id,
        type: NotificationType.MEMBERSHIP_REQUEST,
        title: 'New membership request',
        body: 'A volunteer has requested to join your organisation.',
        referenceId: saved.id,
        referenceType: 'organisation_membership',
      });
    }

    return {
      id: saved.id,
      organisationId,
      status: saved.status,
      role: saved.role,
      message: 'Membership request submitted successfully',
    };
  }

  async getMyMemberships(userId: string) {
    const memberships = await this.members.find({
      where: { user: { id: userId } },
      relations: { organisation: true },
    });

    return memberships.map((membership) => ({
      id: membership.id,
      organisationId: membership.organisation.id,
      organisationName: membership.organisation.org_name,
      logoUrl: membership.organisation.logo_url ?? null,
      status: membership.status,
      role: membership.role,
    }));
  }

  async getPendingMembershipRequests(userId: string) {
    const organisation = await this.findByOwner(userId);
    if (!organisation) throw new NotFoundException('Organisation not found');

    const requests = await this.members.find({
      where: {
        organisation: { id: organisation.id },
        status: OrganisationMemberStatus.PENDING,
      },
      relations: { user: true },
      order: { id: 'DESC' },
    });

    return requests.map((request) => ({
      id: request.id,
      volunteerId: request.user.id,
      volunteerName: request.user.name,
      volunteerEmail: request.user.email,
      status: request.status,
    }));
  }

  async reviewMemberRequest(
    organisationId: string,
    membershipId: string,
    ownerId: string,
    dto: ReviewOrganisationMemberDto,
  ) {
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: { user: true },
    });

    if (!ownerMembership) throw new NotFoundException('Organisation not found');

    const member = await this.members.findOne({
      where: {
        id: membershipId,
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.PENDING,
      },
      relations: { user: true },
    });

    if (!member) throw new NotFoundException('Pending membership request not found');

    member.status = dto.status;

    if (dto.status === OrganisationMemberStatus.APPROVED) {
      if (!dto.role) throw new BadRequestException('Role is required for approval');
      member.role = dto.role;
    }

    member.decidedBy = ownerMembership.user;
    member.decidedAt = new Date();

    const savedMember = await this.members.save(member);
    const approved = savedMember.status === OrganisationMemberStatus.APPROVED;

    await this.notifications.create({
      userId: savedMember.user.id,
      type: NotificationType.SYSTEM,
      title: approved ? 'Membership request approved' : 'Membership request rejected',
      body: approved
        ? 'Your request to join the organisation has been approved.'
        : 'Your request to join the organisation has been rejected.',
      referenceId: organisationId,
      referenceType: 'organisation_membership',
    });

    return {
      membershipId: savedMember.id,
      status: savedMember.status,
      role: savedMember.role,
      decidedAt: savedMember.decidedAt,
    };
  }

  async removeMember(organisationId: string, membershipId: string, ownerId: string) {
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
    });

    if (!ownerMembership) throw new NotFoundException('Organisation not found');

    const member = await this.members.findOne({
      where: {
        id: membershipId,
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: { user: true },
    });

    if (!member) throw new NotFoundException('Approved member not found');

    if (member.role === OrganisationMemberRole.OWNER) {
      throw new BadRequestException('An owner cannot remove another owner');
    }

    member.status = OrganisationMemberStatus.REMOVED;
    const savedMember = await this.members.save(member);

    await this.notifications.create({
      userId: savedMember.user.id,
      type: NotificationType.SYSTEM,
      title: 'Removed from organisation',
      body: 'You have been removed from the organisation.',
      referenceId: organisationId,
      referenceType: 'organisation_membership',
    });

    return {
      membershipId: savedMember.id,
      status: savedMember.status,
      message: 'Member removed successfully',
    };
  }

  async decideMembershipRequest(
    userId: string,
    membershipId: string,
    status: OrganisationMemberStatus.APPROVED | OrganisationMemberStatus.REJECTED,
  ) {
    const organisation = await this.findByOwner(userId);
    if (!organisation) throw new NotFoundException('Organisation not found');

    const membership = await this.members.findOne({
      where: {
        id: membershipId,
        organisation: { id: organisation.id },
        status: OrganisationMemberStatus.PENDING,
      },
    });

    if (!membership) throw new NotFoundException('Pending membership request not found');

    membership.status = status;
    membership.decidedBy = { id: userId } as User;
    membership.decidedAt = new Date();

    await this.members.save(membership);

    return {
      id: membership.id,
      status: membership.status,
      message: `Membership request ${status} successfully`,
    };
  }

  async getById(
    id: string,
    userId: string,
    userRole: string,
  ): Promise<OrganisationOwnerResponse | OrganisationPublicResponse> {
    const organisation = await this.organisations.findOne({
      where: { id },
      relations: { members: { user: true } },
    });
    if (!organisation) throw new NotFoundException('Organisation not found');

    const isOwner = organisation.members?.some(
      (member) =>
        member.user?.id === userId &&
        member.role === OrganisationMemberRole.OWNER &&
        member.status === OrganisationMemberStatus.APPROVED,
    );
    const isAdmin = userRole === 'admin';
    if (
      organisation.verification_status !== VerificationStatus.VERIFIED &&
      !isOwner &&
      !isAdmin
    ) {
      throw new NotFoundException('Organisation not found');
    }

    const ownerId =
      organisation.members?.find(
        (member) =>
          member.role === OrganisationMemberRole.OWNER &&
          member.status === OrganisationMemberStatus.APPROVED,
      )?.user?.id ?? userId;

    if (isOwner || isAdmin) return this.toOwnerResponse(organisation, ownerId);
    return this.toPublicResponse(organisation, ownerId);
  }

  private async findByOwner(userId: string): Promise<Organisation | null> {
    const membership = await this.organisationAccess.findApprovedOwnerMembership(userId);
    return membership?.organisation ?? null;
  }

  private assertVerificationDocumentOwner(userId: string, document: string | undefined): void {
    if (
      document?.startsWith('verification-documents/') &&
      !document.startsWith(`verification-documents/${userId}/`)
    ) {
      throw new BadRequestException('Verification document must belong to this organisation');
    }
  }
  private assertOrganisationLogoOwner(
    userId: string,
    logoUrl?: string | null,
  ): void {
    if (!logoUrl) return;

    const expectedPrefix = `organisation-logos/${userId}/`;

    if (!logoUrl.startsWith(expectedPrefix)) {
      throw new BadRequestException(
        'Logo must belong to the current organisation user',
      );
    }
  }

  private async toOwnerResponse(organisation: Organisation, userId: string): Promise<OrganisationOwnerResponse> {
    return {
      id: organisation.id,
      orgName: organisation.org_name,
      about: organisation.about ?? null,
      website: organisation.website ?? null,
      logoUrl: organisation.logo_url ?? null,
      registrationType: organisation.registration_type ?? null,
      registrationId: organisation.registration_id ?? null,
      verificationDocUrl: this.publicLegacyDocumentReference(
        organisation.verification_doc_url,
      ),
      hasVerificationDocument: Boolean(organisation.verification_doc_url),
      verificationStatus: organisation.verification_status,
      ratingAvg: organisation.rating_avg,
      reviewCount: await this.reviews.count({ where: { given_to: { id: userId } } }),
    };
  }

  private async toPublicResponse(organisation: Organisation, userId: string): Promise<OrganisationPublicResponse> {
    return {
      id: organisation.id,
      orgName: organisation.org_name,
      about: organisation.about ?? null,
      website: organisation.website ?? null,
      logoUrl: organisation.logo_url ?? null,
      registrationType: organisation.registration_type ?? null,
      verificationStatus: organisation.verification_status,
      ratingAvg: organisation.rating_avg,
      reviewCount: await this.reviews.count({ where: { given_to: { id: userId } } }),
    };
  }
  async transferOwnership(
  organisationId: string,
  ownerId: string,
  input: TransferOwnershipDto,
) {
  return this.dataSource.transaction(async (manager) => {
    const membersRepo = manager.getRepository(OrganisationMember);

    // Check and lock the current owner's membership
    const currentOwner = await membersRepo.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      lock: { mode: 'pessimistic_write' },
    });

    if (!currentOwner) {
      throw new NotFoundException('Current organisation owner not found');
    }

    // Find and lock the selected approved member
    const newOwner = await membersRepo.findOne({
      where: {
        id: input.newOwnerMembershipId,
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.APPROVED,
      },
      lock: { mode: 'pessimistic_write' },
    });

    if (!newOwner) {
      throw new NotFoundException('Approved member not found');
    }

    if (newOwner.id === currentOwner.id) {
      throw new BadRequestException('You are already the organisation owner');
    }

    if (newOwner.role === OrganisationMemberRole.OWNER) {
      throw new ConflictException('Selected member is already an owner');
    }

    // Transfer both roles
    currentOwner.role = OrganisationMemberRole.RECRUITER;
    newOwner.role = OrganisationMemberRole.OWNER;

    await membersRepo.save([currentOwner, newOwner]);

    return {
      message: 'Ownership transferred successfully',
      previousOwnerMembershipId: currentOwner.id,
      newOwnerMembershipId: newOwner.id,
    };
  });
}
  private isUniqueViolation(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    const queryError = error as { code?: string; driverError?: { code?: string } };
    return queryError.code === '23505' || queryError.driverError?.code === '23505';
  }

  private publicLegacyDocumentReference(value: string | null | undefined): string | null {
    if (!value || value.startsWith('verification-documents/')) return null;
    return value;
  }
}
