import { ReviewOrganisationMemberDto } from '../../dtos/organisation/review-organisation-member.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, type QueryDeepPartialEntity } from 'typeorm';
import { Organisation } from '../../database/entities/organisation.entity';
import { OrganisationMember } from '../../database/entities/organisation-member.entity';
import { OrganisationMemberRole } from '../../database/enums/organisation-member-role.enum';
import { OrganisationMemberStatus } from '../../database/enums/organisation-member-status.enum';
import { Review } from '../../database/entities/review.entity';
import { VerificationStatus } from '../../database/enums/verification-status.enum';
import { CreateOrganisationDto } from '../../dtos/organisation/create-organisation.dto';
import { UpdateOrganisationDto } from '../../dtos/organisation/update-organisation.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../../database/enums/notification-type.enum';
import { TransferOwnershipDto } from '../../dtos/organisation/transfer-ownership.dto';



type OrganisationOwnerResponse = {
  id: string;
  orgName: string;
  about: string | null;
  website: string | null;
  registrationType: string | null;
  registrationId: string | null;
  verificationDocUrl: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  reviewCount: number;
};

type OrganisationPublicResponse = {
  id: string;
  orgName: string;
  about: string | null;
  website: string | null;
  registrationType: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  reviewCount: number;
};

type OrganisationChanges = {
  org_name?: string;
  about?: string | null;
  website?: string | null;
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
    private readonly notifications: NotificationsService,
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

    const organisation = this.organisations.create();
    organisation.org_name = orgName;
    if (input.about !== undefined) organisation.about = input.about;
    if (input.website !== undefined) organisation.website = input.website;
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
    const organisation = await this.findByOwner(userId);
    if (!organisation) throw new NotFoundException('Organisation profile has not been created');
    return this.toOwnerResponse(organisation, userId);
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

    const result = await this.organisations.update(
      { id: organisation.id, verification_status: VerificationStatus.REJECTED },
      { verification_status: VerificationStatus.PENDING },
    );
    if (result.affected === 0) {
      throw new ConflictException('Only rejected organisations can be resubmitted');
    }

    const updated = await this.organisations.findOne({ where: { id: organisation.id } });
    if (!updated) throw new NotFoundException('Organisation profile not found');
    return this.toOwnerResponse(updated, userId);
  }

  async getPendingRequests(
    organisationId: string,
    ownerId: string,
  ) {
    // Verify that the logged-in user is an approved owner
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
    });

    if (!ownerMembership) {
      throw new NotFoundException('Organisation not found');
    }

    // Fetch pending membership requests
    const pendingMembers = await this.members.find({
      where: {
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.PENDING,
      },
      relations: {
        user: true,
      },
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

  async reviewMemberRequest(
    organisationId: string,
    membershipId: string,
    ownerId: string,
    dto: ReviewOrganisationMemberDto,
  ) {
    // Verify that the logged-in user is an approved owner
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: {
        user: true,
      },
    });

    if (!ownerMembership) {
      throw new NotFoundException('Organisation not found');
    }

    // Find the pending membership request
    const member = await this.members.findOne({
      where: {
        id: membershipId,
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.PENDING,
      },
      relations: {
        user: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Pending membership request not found');
    }

    // Update membership decision
    member.status = dto.status;

    if (dto.status === OrganisationMemberStatus.APPROVED) {
      if (!dto.role) {
        throw new BadRequestException('Role is required for approval');
      }

      member.role = dto.role;
    }

    member.decidedBy = ownerMembership.user;
    member.decidedAt = new Date();

    const savedMember = await this.members.save(member);

    // Notify the member about the decision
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


  async removeMember(
    organisationId: string,
    membershipId: string,
    ownerId: string,
  ) {
    // Verify that the logged-in user is an approved owner
    const ownerMembership = await this.members.findOne({
      where: {
        organisation: { id: organisationId },
        user: { id: ownerId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
    });

    if (!ownerMembership) {
      throw new NotFoundException('Organisation not found');
    }

    // Find the approved member to remove
    const member = await this.members.findOne({
      where: {
        id: membershipId,
        organisation: { id: organisationId },
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: {
        user: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Approved member not found');
    }

    // An owner cannot remove another owner
    if (member.role === OrganisationMemberRole.OWNER) {
      throw new BadRequestException('An owner cannot remove another owner');
    }

    // Mark member as removed
    member.status = OrganisationMemberStatus.REMOVED;

    const savedMember = await this.members.save(member);

    // Notify the removed member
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
    const membership = await this.members.findOne({
      where: {
        user: { id: userId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: { organisation: true },
    });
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

  private async toOwnerResponse(organisation: Organisation, userId: string): Promise<OrganisationOwnerResponse> {
    return {
      id: organisation.id,
      orgName: organisation.org_name,
      about: organisation.about ?? null,
      website: organisation.website ?? null,
      registrationType: organisation.registration_type ?? null,
      registrationId: organisation.registration_id ?? null,
      verificationDocUrl: organisation.verification_doc_url ?? null,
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
}
