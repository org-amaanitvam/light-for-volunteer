import { Body, Controller, ForbiddenException, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { OtpService } from './otp.service';
import { SendOtpDto } from '../../dtos/otp/send-otp.dto';
import { VerifyOtpDto } from '../../dtos/otp/verify-otp.dto';

@Controller('otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  @Public()
  @Post('send')
  @HttpCode(HttpStatus.OK)
  async sendOtp(
  @Body() dto: SendOtpDto,
  @Req() request: Request,
) {
  if (dto.purpose === 'login') {
    throw new ForbiddenException(
      'Login OTP can only be requested through login',
    );
  }

  const ip =
    request.ip ||
    request.socket.remoteAddress ||
    'unknown';

  return this.otpService.sendOtp(dto, ip);
}

  @Public()
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
  @Body() dto: VerifyOtpDto,
  @Req() request: Request,
) {
  if (dto.purpose === 'login') {
    throw new ForbiddenException(
      'Login OTP must be verified through login',
    );
  }

  const ip =
    request.ip ||
    request.socket.remoteAddress ||
    'unknown';

  return this.otpService.verifyOtp(dto, ip);
}
}