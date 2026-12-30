import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Organisation } from '../../database/entities/organisation.entity';
import { OrganisationMember } from '../../database/entities/organisation-member.entity';
import { Review } from '../../database/entities/review.entity';
import { OrganisationDocument } from '../../database/entities/organisation-document.entity';
import { User } from '../users/entities/user.entity';

import { NotificationsModule } from '../notifications/notifications.module';
import { OrganisationDocumentsModule } from './organisation-documents.module';
import { StorageModule } from '../storage/storage.module';

import { OrganisationsController } from './organisations.controller';
import { OrganisationsService } from './organisations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organisation,
      OrganisationMember,
      Review,
      User,
      OrganisationDocument,
    ]),
    OrganisationDocumentsModule,
    StorageModule,
    NotificationsModule,
  ],
  controllers: [OrganisationsController],
  providers: [OrganisationsService],
})
export class OrganisationsModule {}
