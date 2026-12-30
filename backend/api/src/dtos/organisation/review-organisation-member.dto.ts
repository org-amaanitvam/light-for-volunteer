import { IsIn, ValidateIf } from 'class-validator';

import { OrganisationMemberRole } from '../../database/enums/organisation-member-role.enum';
import { OrganisationMemberStatus } from '../../database/enums/organisation-member-status.enum';

export class ReviewOrganisationMemberDto {
  @IsIn([
    OrganisationMemberStatus.APPROVED,
    OrganisationMemberStatus.REJECTED,
  ])
  status: OrganisationMemberStatus;

  @ValidateIf((dto) => dto.status === OrganisationMemberStatus.APPROVED)
  @IsIn([
    OrganisationMemberRole.RECRUITER,
    OrganisationMemberRole.VIEWER,
  ])
  role?: OrganisationMemberRole;
}