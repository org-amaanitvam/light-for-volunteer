import { IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from '../../dtos/application/create-application.dto';
import { UpdateApplicationStatusDto } from '../../dtos/application/update-application-status.dto';
import { BulkUpdateApplicationStatusDto } from '../../dtos/application/bulk-change-application-status.dto';
import type { JwtAccessPayload } from '../auth/interfaces/jwt-payload.interface';

class AttendanceCodeDto {
  @IsInt()
  @Min(1)
  @Max(24)
  hours: number;
}

class CheckInDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  token: string;
}

class SubmitWorkDto {
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  submission: string;
}

@ApiTags('applications')
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly service: ApplicationsService) {}

  @Public()
  @Get('ping')
  ping() {
    return { module: 'applications', status: 'ok', owner: 'Samman' };
  }

  @ApiBearerAuth()
  @Roles('organisation', 'admin')
  @Post('opportunity/:opportunityId/attendance-code')
  createAttendanceCode(
    @Param('opportunityId', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() body: AttendanceCodeDto,
  ) {
    return this.service.createAttendanceCode(id, user.sub, user.role, body.hours);
  }

  @ApiBearerAuth()
  @Roles('volunteer')
  @Post('check-in')
  checkIn(@CurrentUser('sub') volunteerId: string, @Body() body: CheckInDto) {
    return this.service.checkIn(body.token, volunteerId);
  }

  @ApiBearerAuth()
  @Roles('volunteer')
  @Post(':id/work')
  submitWork(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') volunteerId: string,
    @Body() body: SubmitWorkDto,
  ) {
    return this.service.submitWork(id, volunteerId, body.submission);
  }

  @ApiBearerAuth()
  @Roles('volunteer')
  @ApiOperation({ summary: 'Submit an application' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: JwtAccessPayload, @Body() dto: CreateApplicationDto) {
    // Access tokens identify users with `sub` (rather than `id`).
    const volunteerId = user?.sub || (user as any)?.id;
    return this.service.create(volunteerId, dto);
  }

  @ApiBearerAuth()
  @Roles('volunteer')
  @Get('mine')
  @ApiOperation({ summary: 'List applications submitted by the current volunteer' })
  findMine(@CurrentUser('sub') volunteerId: string) {
    return this.service.findMine(volunteerId);
  }

  @ApiBearerAuth()
  @Roles('organisation', 'admin')
  @Get('opportunity/:opportunityId')
  @ApiOperation({ summary: 'List applicants for an organisation-owned opportunity' })
  findForOpportunity(
    @Param('opportunityId') opportunityId: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.service.findForOpportunity(opportunityId, user.sub, user.role);
  }

  @ApiBearerAuth()
  @Roles('organisation', 'admin')
  @ApiOperation({ summary: 'Update an application status for an owned opportunity' })
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() body: UpdateApplicationStatusDto,
  ) {
    return this.service.updateStatus(id, body.status, user.sub, user.role, body.hoursCompleted);
  }

  @ApiBearerAuth()
  @Roles('organisation', 'admin')
  @ApiOperation({ summary: 'Update the status of several applications at once' })
  @Patch('status/bulk')
  bulkUpdateStatus(
    @CurrentUser() user: JwtAccessPayload,
    @Body() body: BulkUpdateApplicationStatusDto,
  ) {
    return this.service.bulkUpdateStatus(
      body.applicationIds, body.status, user.sub, user.role, body.hoursCompleted,
    );
  }
}
