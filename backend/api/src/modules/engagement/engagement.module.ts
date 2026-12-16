import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Opportunity } from '../../database/entities/opportunity.entity';
import { VolunteerRecommendationPreference } from '../../database/entities/volunteer-recommendation-preference.entity';
import { ApplicationsModule } from '../applications/applications.module';
import { EmailModule } from '../email/email.module';
import { User } from '../users/entities/user.entity';
import { EngagementController } from './engagement.controller';
import { EngagementService } from './engagement.service';
import { WhatsAppService } from './whatsapp.service';

@Module({
  imports: [TypeOrmModule.forFeature([Opportunity, User, VolunteerRecommendationPreference]), EmailModule, ApplicationsModule],
  controllers: [EngagementController],
  providers: [EngagementService, WhatsAppService],
})
export class EngagementModule {}
