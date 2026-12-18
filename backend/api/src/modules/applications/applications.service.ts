import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application } from '../../database/entities/application.entity';
import { Opportunity } from '../../database/entities/opportunity.entity';
import { VolunteerProfile } from '../../database/entities/volunteer-profile.entity';
import { OrganisationMember } from '../../database/entities/organisation-member.entity';
import { OrganisationMemberRole } from '../../database/enums/organisation-member-role.enum';
import { OrganisationMemberStatus } from '../../database/enums/organisation-member-status.enum';
import { ApplicationStatus } from '../../database/enums/application-status.enum';
import { OpportunityStatus } from '../../database/enums/opportunity-status.enum';
import { CreateApplicationDto } from '../../dtos/application/create-application.dto';
import { GamificationService } from '../gamification/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../../database/enums/notification-type.enum';
import { In, IsNull } from 'typeorm';
import { LocationType } from '../../database/enums/location-type.enum';

const CHECK_IN_AUDIENCE = 'volunteer-attendance';
const CHECK_IN_SECONDS = 15 * 60;

/**
 * Pitch/application lifecycle.
 *
 * Owner: Samman. Auth (src/modules/auth) is the reference
 * for service/controller patterns.
 */
@Injectable()
export class ApplicationsService {
  private readonly logger = new Logger(ApplicationsService.name);

  constructor(
    @InjectRepository(Application)
    private readonly applicationRepo: Repository<Application>,
    @InjectRepository(Opportunity)
    private readonly opportunityRepo: Repository<Opportunity>,
    @InjectRepository(VolunteerProfile)
    private readonly volunteerProfileRepo: Repository<VolunteerProfile>,
    @InjectRepository(OrganisationMember)
    private readonly memberRepo: Repository<OrganisationMember>,
    private readonly gamificationService: GamificationService,
    private readonly notifications: NotificationsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) { }

  async create(volunteerId: string, dto: CreateApplicationDto) {
    const opportunity = await this.opportunityRepo.findOne({
      where: { id: dto.opportunityId },
      relations: { organisation: true },
    });
    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    const today = new Date().toISOString().slice(0, 10);
    if (opportunity.status !== OpportunityStatus.LIVE ||
        (opportunity.deadline && new Date(opportunity.deadline).toISOString().slice(0, 10) < today)) {
      throw new BadRequestException('Applications are closed for this opportunity');
    }

    try {
      const { saved, previousApplicationCount } = await this.applicationRepo.manager.transaction(async (manager) => {
        // Serialize applications for the same volunteer across web and WhatsApp.
        await manager.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [volunteerId]);
        const applications = manager.getRepository(Application);
        const existing = await applications.exists({
          where: { opportunity: { id: dto.opportunityId }, volunteer: { id: volunteerId } },
        });
        if (existing) throw new ConflictException('You have already applied to this opportunity');

        const previousApplicationCount = await applications.count({ where: { volunteer: { id: volunteerId } } });
        await manager.createQueryBuilder().insert().into(VolunteerProfile)
          .values({ user: { id: volunteerId } }).orIgnore().execute();

        const saved = await applications.save(applications.create({
          opportunity,
          volunteer: { id: volunteerId },
          pitch_text: dto.pitchText.trim(),
        }));
        return { saved, previousApplicationCount };
      });

      try {
        const organisationOwnerId = opportunity.organisation
          ? await this.findApprovedOwnerId(opportunity.organisation.id)
          : null;
        if (organisationOwnerId) await this.notifications.create({
          userId: organisationOwnerId,
          type: NotificationType.APPLICATION_UPDATE,
          title: 'New volunteer application',
          body: `A volunteer applied to "${opportunity.title}".`,
          referenceId: opportunity.id,
          referenceType: 'opportunity',
        });
      } catch {
        this.logger.warn(`Application ${saved.id} was saved, but its organisation notification could not be sent.`);
      }

      if (previousApplicationCount === 0) {
        try {
          await this.gamificationService.awardPoints(
            volunteerId,
            'first_application',
            `first-application:${volunteerId}`,
            10,
          );
          await this.gamificationService.awardBadge(volunteerId, 'FIRST_STEP');
        } catch (error) {
          // Keep a successful application successful if optional gamification
          // data (such as the badge catalogue) has not been seeded yet.
          this.logger.warn(
            `Application ${saved.id} was saved, but first-application rewards could not be issued: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      return {
        ...this.serialize(saved),
        opportunity_id: opportunity.id,
      };
    }  catch (err: unknown) {
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    err.code === '23505'
  ) {
    throw new ConflictException('You have already applied to this opportunity');
  }
  throw err;
}
  }

  async findMine(volunteerId: string) {
    const applications = await this.applicationRepo.find({
      where: { volunteer: { id: volunteerId } },
      relations: { opportunity: { organisation: true } },
      order: { applied_at: 'DESC' },
    });
    return applications.map((application) => this.serialize(application));
  }

  async findForOpportunity(opportunityId: string, userId: string, userRole: string) {
    const opportunity = await this.opportunityRepo.findOne({
      where: { id: opportunityId },
      relations: { organisation: true },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');
    if (
      userRole !== 'admin' &&
      !(await this.isApprovedOwner(opportunity.organisation?.id, userId))
    ) {
      throw new ForbiddenException('You can only review applicants to your own opportunities');
    }

    const applications = await this.applicationRepo.find({
      where: { opportunity: { id: opportunityId } },
      relations: { opportunity: { organisation: true }, volunteer: true },
      order: { applied_at: 'ASC' },
    });
    return applications.map((application) => ({
      ...this.serialize(application),
      volunteer: {
        id: application.volunteer.id,
        name: application.volunteer.name,
        email: application.volunteer.email,
        city: application.volunteer.city,
      },
    }));
  }

  async createAttendanceCode(id: string, userId: string, role: string, hours: number) {
    const opportunity = await this.opportunityRepo.findOne({
      where: { id },
      relations: { organisation: true },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');
    if (role !== 'admin' && !(await this.isApprovedOwner(opportunity.organisation?.id, userId))) {
      throw new ForbiddenException('You can only issue codes for your own drives');
    }
    if (opportunity.micro_task || opportunity.location_type === LocationType.REMOTE ||
        opportunity.status !== OpportunityStatus.LIVE) {
      throw new BadRequestException('Check-in codes are available for live in-person and hybrid drives');
    }

    const token = await this.jwt.signAsync({ opportunityId: id, hours }, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithm: 'HS256',
      audience: CHECK_IN_AUDIENCE,
      expiresIn: CHECK_IN_SECONDS,
    });
    return { token, expiresInSeconds: CHECK_IN_SECONDS };
  }

  async checkIn(token: string, volunteerId: string) {
    const claims = await this.jwt.verifyAsync<{ opportunityId: string; hours: number }>(token, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithms: ['HS256'],
      audience: CHECK_IN_AUDIENCE,
    }).catch(() => {
      throw new BadRequestException('Check-in code is invalid or expired');
    });
    const application = await this.applicationRepo.findOne({
      where: { opportunity: { id: claims.opportunityId }, volunteer: { id: volunteerId } },
      relations: { opportunity: { organisation: true }, volunteer: true },
    });
    if (!application) throw new NotFoundException('No application found for this drive');
    if (application.verification_method === 'qr_check_in') return this.serialize(application);
    if (application.status !== ApplicationStatus.SELECTED ||
        application.opportunity.status !== OpportunityStatus.LIVE ||
        application.opportunity.location_type === LocationType.REMOTE ||
        application.opportunity.micro_task) {
      throw new BadRequestException('Check-in requires a selected application for a live drive');
    }
    return this.transitionStatus(application, ApplicationStatus.COMPLETED, claims.hours, 'qr_check_in');
  }

  async submitWork(id: string, volunteerId: string, submission: string) {
    const application = await this.applicationRepo.findOne({
      where: { id, volunteer: { id: volunteerId } },
      relations: { opportunity: { organisation: true }, volunteer: true },
    });
    if (!application) throw new NotFoundException('Application not found');
    if (!application.opportunity.micro_task || application.status !== ApplicationStatus.SELECTED) {
      throw new BadRequestException('Only selected micro-volunteering applications can submit work');
    }
    if (!submission.trim()) throw new BadRequestException('Enter a work submission');
    const saved = await this.applicationRepo.update({
      id, status: ApplicationStatus.SELECTED, work_submission: IsNull(),
    }, { work_submission: submission.trim() });
    if (!saved.affected) throw new ConflictException('Work was already submitted or the application changed');
    application.work_submission = submission.trim();
    return this.serialize(application);
  }

  async updateStatus(id: string, status: ApplicationStatus, userId: string, userRole: string, hoursCompleted?: number) {
    const application = await this.applicationRepo.findOne({
      where: { id },
      relations: { opportunity: { organisation: true }, volunteer: true },
    });
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (
      userRole !== 'admin' &&
      !(await this.isApprovedOwner(application.opportunity.organisation?.id, userId))
    ) {
      throw new ForbiddenException('You can only update applicants to your own opportunities');
    }

    if (status === ApplicationStatus.COMPLETED && application.opportunity.micro_task) {
      if (!application.work_submission) {
        throw new BadRequestException('The volunteer must submit work before it can be approved');
      }
      return this.transitionStatus(application, status, 1, 'micro_task_review');
    }
    return this.transitionStatus(application, status, hoursCompleted);
  }

  private async transitionStatus(
    application: Application,
    status: ApplicationStatus,
    hoursCompleted?: number,
    verificationMethod?: NonNullable<Application['verification_method']>,
  ) {
    const allowed: Record<ApplicationStatus, ApplicationStatus[]> = {
      [ApplicationStatus.APPLIED]: [ApplicationStatus.SHORTLISTED, ApplicationStatus.SELECTED, ApplicationStatus.REJECTED],
      [ApplicationStatus.SHORTLISTED]: [ApplicationStatus.SELECTED, ApplicationStatus.REJECTED],
      [ApplicationStatus.SELECTED]: [ApplicationStatus.COMPLETED, ApplicationStatus.REJECTED],
      [ApplicationStatus.COMPLETED]: [],
      [ApplicationStatus.REJECTED]: [],
    };
    if (status !== application.status && !allowed[application.status].includes(status)) {
      throw new BadRequestException(`Cannot move an application from ${application.status} to ${status}`);
    }

    const previousStatus = application.status;
    if (status === previousStatus && application.verification_method) {
      return this.serialize(application);
    }
    application.status = status;
    if (status === ApplicationStatus.COMPLETED && !application.completed_at) {
      application.completed_at = new Date();
    }
    if (status === ApplicationStatus.COMPLETED && hoursCompleted !== undefined) {
      application.completed_hours = hoursCompleted;
    }
    application.verification_method = verificationMethod ?? application.verification_method;
    const result = await this.applicationRepo.update(
      { id: application.id, status: previousStatus, verification_method: IsNull() },
      {
        status: application.status,
        completed_at: application.completed_at,
        completed_hours: application.completed_hours,
        verification_method: application.verification_method,
      },
    );
    if (!result.affected) throw new ConflictException('The application changed. Refresh and try again.');
    const saved = application;

    if (previousStatus !== status) {
      try {
        await this.notifications.create({
          userId: application.volunteer.id,
          type: NotificationType.APPLICATION_UPDATE,
          title: 'Application status updated',
          body: `Your application for "${application.opportunity.title}" is now ${status}.`,
          referenceId: application.id,
          referenceType: 'application',
        });
      } catch {
        this.logger.warn(`Application ${saved.id} changed status, but its volunteer notification could not be sent.`);
      }

    }

    if (status === ApplicationStatus.COMPLETED) {
      const volunteerId = application.volunteer.id;
      try {
        await this.volunteerProfileRepo
          .createQueryBuilder()
          .insert()
          .into(VolunteerProfile)
          .values({ user: { id: volunteerId } })
          .orIgnore()
          .execute();
        await this.gamificationService.awardPoints(
          volunteerId,
          'opportunity_completed',
          `opportunity-completed:${application.id}`,
          50,
        );
        const completedCount = await this.applicationRepo.count({
          where: { volunteer: { id: volunteerId }, status: ApplicationStatus.COMPLETED },
        });
        if (completedCount >= 5) await this.gamificationService.awardBadge(volunteerId, 'FIVE_COMPLETIONS');
      } catch (error) {
        this.logger.warn(
          `Application ${saved.id} was completed, but gamification rewards could not be issued: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return this.serialize(saved);
  }

  private serialize(application: Application) {
    return {
      id: application.id,
      opportunity_id: application.opportunity?.id,
      opportunity_title: application.opportunity?.title,
      micro_task: application.opportunity?.micro_task ?? false,
      organisation: application.opportunity?.organisation?.org_name,
      volunteer_id: application.volunteer?.id,
      pitch_text: application.pitch_text,
      status: application.status,
      applied_at: application.applied_at,
      completed_at: application.completed_at ?? null,
      completed_hours: application.completed_hours ?? 0,
      verification_method: application.verification_method ?? null,
      work_submission: application.work_submission ?? null,
    };
  }

  private async findApprovedOwnerId(organisationId: string): Promise<string | null> {
    const owner = await this.memberRepo.findOne({
      where: {
        organisation: { id: organisationId },
        role: OrganisationMemberRole.OWNER,
        status: OrganisationMemberStatus.APPROVED,
      },
      relations: { user: true },
    });
    return owner?.user.id ?? null;
  }

  private async isApprovedOwner(
    organisationId: string | undefined,
    userId: string,
  ): Promise<boolean> {
    if (!organisationId) return false;
    return Boolean(
      await this.memberRepo.findOne({
        where: {
          organisation: { id: organisationId },
          user: { id: userId },
          role: OrganisationMemberRole.OWNER,
          status: OrganisationMemberStatus.APPROVED,
        },
      }),
    );
  }

  async bulkUpdateStatus(
    ids: string[],
    status: ApplicationStatus,
    userId: string,
    userRole: string,
    hoursCompleted?: number,
  ) {
    const applications = await this.applicationRepo.find({
      where: { id: In(ids) },
      relations: { opportunity: { organisation: true } },
    });

    const foundIds = new Set(applications.map((a) => a.id));
    const missing = ids.filter((id) => !foundIds.has(id));
    if (missing.length) {
      throw new NotFoundException(`Applications not found: ${missing.join(', ')}`);
    }

    // Authorise every organisation up front so a mixed batch fails as a whole.
    if (userRole !== 'admin') {
      const orgIds = [...new Set(applications.map((a) => a.opportunity.organisation?.id))];
      for (const orgId of orgIds) {
        if (!(await this.isApprovedOwner(orgId, userId))) {
          throw new ForbiddenException('You can only update applicants to your own opportunities');
        }
      }
    }

    const results: { id: string; ok: boolean; error?: string }[] = [];
    for (const id of ids) {
      try {
        await this.updateStatus(id, status, userId, userRole, hoursCompleted);
        results.push({ id, ok: true });
      } catch (err) {
        results.push({ id, ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    }
    return { updated: results.filter((r) => r.ok).length, results };
  }
}

