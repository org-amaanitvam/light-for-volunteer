
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

import { CreateOrganisationDto } from '../../dtos/organisation/create-organisation.dto';
import { UpdateOrganisationDto } from '../../dtos/organisation/update-organisation.dto';
import { ReviewOrganisationMemberDto } from '../../dtos/organisation/review-organisation-member.dto';

import { Roles } from '../auth/decorators/roles.decorator';
import { OrganisationsService } from './organisations.service';
import { TransferOwnershipDto } from '../../dtos/organisation/transfer-ownership.dto';
import type { JwtAccessPayload } from '../auth/interfaces/jwt-payload.interface';
import { OrganisationMemberStatus } from '../../database/enums/organisation-member-status.enum';

@ApiTags('organisations')
@ApiBearerAuth()
@Controller('organisations')
export class OrganisationsController {
  constructor(private readonly service: OrganisationsService) {}

  @Roles('organisation')
  @Post()
  @ApiOperation({ summary: 'Create the authenticated organisation profile' })
  create(
    @CurrentUser('sub') userId: string,
    @Body() body: CreateOrganisationDto,
  ) {
    return this.service.create(userId, body);
  }

  @Roles('organisation')
  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated organisation profile' })
  getMe(@CurrentUser('sub') userId: string) {
    return this.service.getMe(userId);
  }

  @Roles('organisation')
  @Get('me/verification-document/download')
  @ApiOperation({ summary: 'Get a private download URL for the legacy verification document' })
  getMyVerificationDocumentDownloadUrl(@CurrentUser() user: JwtAccessPayload) {
    return this.service.getMyVerificationDocumentDownloadUrl(user);
  }

  @Roles('organisation')
  @Patch('me')
  @ApiOperation({ summary: 'Update the authenticated organisation profile' })
  updateMe(
    @CurrentUser('sub') userId: string,
    @Body() body: UpdateOrganisationDto,
  ) {
    return this.service.updateMe(userId, body);
  }

  @Roles('organisation')
  @Post('me/resubmit')
  @HttpCode(200)
  @ApiOperation({ summary: 'Resubmit a rejected organisation for verification' })
  resubmit(@CurrentUser('sub') userId: string) {
    return this.service.resubmit(userId);
  }

  @Public()
  @Get('ping')
  ping() {
    return { module: 'organisations', status: 'ok', owner: 'Dhruv' };
  }

  // Owner: list pending membership requests
  @Roles('organisation')
  @Get(':organisationId/members/pending')
  @ApiOperation({ summary: 'List pending join requests for an organisation' })
  getPendingRequests(
    @Param('organisationId', ParseUUIDPipe) organisationId: string,
    @CurrentUser('sub') ownerId: string,
  ) {
    return this.service.getPendingRequests(organisationId, ownerId);
  }

  // Owner: approve or reject a membership request
  @Roles('organisation')
  @Patch(':organisationId/members/:membershipId/decision')
  @ApiOperation({ summary: 'Approve or reject an organisation membership request' })
  reviewMemberRequest(
    @Param('organisationId', ParseUUIDPipe) organisationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser('sub') ownerId: string,
    @Body() body: ReviewOrganisationMemberDto,
  ) {
    return this.service.reviewMemberRequest(
      organisationId,
      membershipId,
      ownerId,
      body,
    );
  }

  // Team: public organisation and volunteer membership endpoints
  @Public()
  @Get('public')
  @ApiOperation({ summary: 'List all verified public organisations' })
  getPublicOrganisations() {
    return this.service.getPublicOrganisations();
  }

  @Roles('volunteer')
  @Post(':id/membership')
  @ApiOperation({ summary: 'Request membership in an organisation' })
  requestMembership(
    @Param('id', ParseUUIDPipe) organisationId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.requestMembership(organisationId, userId);
  }

  @Roles('volunteer')
  @Get('me/memberships')
  @ApiOperation({ summary: 'Get my organisation memberships' })
  getMyMemberships(@CurrentUser('sub') userId: string) {
    return this.service.getMyMemberships(userId);
  }

  @Roles('organisation')
  @Get('me/membership-requests')
  @ApiOperation({ summary: 'Get pending organisation membership requests' })
  getPendingMembershipRequests(@CurrentUser('sub') userId: string) {
    return this.service.getPendingMembershipRequests(userId);
  }

  @Roles('organisation')
  @Patch('me/membership-requests/:membershipId/approve')
  @ApiOperation({ summary: 'Approve a membership request' })
  approveMembershipRequest(
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.decideMembershipRequest(
      userId,
      membershipId,
      OrganisationMemberStatus.APPROVED,
    );
  }

  @Roles('organisation')
  @Patch('me/membership-requests/:membershipId/reject')
  @ApiOperation({ summary: 'Reject a membership request' })
  rejectMembershipRequest(
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.decideMembershipRequest(
      userId,
      membershipId,
      OrganisationMemberStatus.REJECTED,
    );
  }

  // Owner: remove a member
  @Roles('organisation')
  @Patch(':organisationId/members/:membershipId/remove')
  @ApiOperation({ summary: 'Remove a member from an organisation' })
  removeMember(
    @Param('organisationId', ParseUUIDPipe) organisationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser('sub') ownerId: string,
  ) {
    return this.service.removeMember(
      organisationId,
      membershipId,
      ownerId,
    );
  }

  // Owner: transfer organisation ownership
  @Roles('organisation')
  @Patch(':organisationId/transfer-ownership')
  @ApiOperation({ summary: 'Transfer organisation ownership to another member' })
  transferOwnership(
    @Param('organisationId', ParseUUIDPipe) organisationId: string,
    @CurrentUser('sub') ownerId: string,
    @Body() body: TransferOwnershipDto,
  ) {
    return this.service.transferOwnership(organisationId, ownerId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an organisation by id' })
  getById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.service.getById(id, userId, userRole);
  }
}
