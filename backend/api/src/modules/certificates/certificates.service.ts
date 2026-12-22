import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application } from '../../database/entities/application.entity';
import { renderSummaryPdf } from '../../common/pdf/render-summary-pdf';
import { ApplicationStatus } from '../../database/enums/application-status.enum';

@Injectable()
export class CertificatesService {
  constructor(@InjectRepository(Application) private readonly applications: Repository<Application>) {}

  async listForVolunteer(userId: string) {
    const completed = await this.applications.find({
      where: { volunteer: { id: userId }, status: ApplicationStatus.COMPLETED },
      relations: { opportunity: { organisation: true } },
      order: { completed_at: 'DESC', applied_at: 'DESC' },
    });
    return completed.map((application) => ({
      id: application.id,
      certificateNumber: this.certificateNumber(application.id),
      opportunityTitle: application.opportunity.title,
      organisation: application.opportunity.organisation?.org_name ?? 'Partner organisation',
      completedAt: application.completed_at ?? application.applied_at,
      hoursVolunteered: application.completed_hours ?? 0,
      verified: true,
      hoursVerificationMethod: application.verification_method ?? null,
    }));
  }

  async createPdf(userId: string, applicationId: string): Promise<{ filename: string; content: Buffer }> {
    const application = await this.applications.findOne({
      where: { id: applicationId, volunteer: { id: userId }, status: ApplicationStatus.COMPLETED },
      relations: { volunteer: true, opportunity: { organisation: true } },
    });
    if (!application) throw new NotFoundException('Certificate not found for a completed opportunity');

    const certNumber = this.certificateNumber(application.id);
    const completedAt = application.completed_at ?? application.applied_at;
    const lines = [
      'CERTIFICATE OF COMPLETION',
      'This certificate is presented to',
      application.volunteer.name,
      `for completing ${application.opportunity.title}`,
      `with ${application.opportunity.organisation?.org_name ?? 'our partner organisation'}`,
      `Completed on ${new Date(completedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`,
      `${application.verification_method ? 'Verified volunteer hours' : 'Recorded volunteer hours'}: ${application.completed_hours ?? 0}`,
      `Certificate ID: ${certNumber}`,
      'Light For Volunteer | Amaanitvam Foundation',
    ];
    return { filename: `${certNumber}.pdf`, content: renderSummaryPdf(lines) };
  }

  private certificateNumber(applicationId: string): string {
    return `LFV-${applicationId.replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
}
