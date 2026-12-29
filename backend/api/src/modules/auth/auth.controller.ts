import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from './decorators/roles.decorator';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ExchangeCodeDto } from './dto/exchange-code.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SignupDto } from './dto/signup.dto';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { OtpService } from '../otp/otp.service';
import type {
  JwtAccessPayload,
  JwtRefreshPayload,
} from './interfaces/jwt-payload.interface';
import { AuthService } from './services/auth.service';
import { ExchangeService } from './services/exchange.service';
import type { User } from '../users/entities/user.entity';
import { LoginOtpDto } from '../../dtos/otp/login-otp.dto';
import { ChangeAdminPasswordDto } from './dto/change-admin-password.dto';

/** Stricter per-route limits for credential endpoints (env-configurable). */
const authThrottle = {
  default: {
    ttl: (Number(process.env.THROTTLE_AUTH_TTL) || 60) * 1000,
    limit: Number(process.env.THROTTLE_AUTH_LIMIT) || 10,
  },
};

/** Slightly tighter throttle for admin login while still allowing 5 wrong attempts. */
const adminLoginThrottle = {
  default: {
    ttl: (Number(process.env.THROTTLE_ADMIN_LOGIN_TTL) || 60) * 1000,
    limit: Number(process.env.THROTTLE_ADMIN_LOGIN_LIMIT) || 6,
  },
};

type RequestWithUser = Request & { user?: User };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly exchangeCodes: ExchangeService,
    private readonly config: ConfigService,
    @Inject(forwardRef(() => OtpService))
    private readonly otpService: OtpService,
  ) {}

  @Public()
  @Post('signup')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Local registration (volunteer | organisation | mentor)' })
  async signup(@Body() dto: SignupDto) {
    await this.otpService.consumeVerifiedOtp(dto.email, 'registration');

    return this.auth.signup(dto);
  }

  @Public()
  @Post('login')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Email + password login - sends OTP' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
  ) {
    const user = await this.auth.verifyCredentials(dto);

    const ip = this.extractClientIp(request);

    await this.otpService.sendOtp(
      {
        email: user.email,
        purpose: 'login',
      },
      ip,
    );

    return {
      requiresOtp: true,
      message: 'Login OTP sent successfully',
    };
  }

  @Public()
  @Post('admin/login')
  @Throttle(adminLoginThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin email + password login with lockout and audit logging' })
  async adminLogin(
    @Body() dto: AdminLoginDto,
    @Req() request: Request,
  ) {
    const ip = this.extractClientIp(request);
    return this.auth.adminLogin(dto, ip);
  }

  @Public()
  @Post('login/verify-otp')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify login OTP and complete login' })
  async verifyLoginOtp(
    @Body() dto: LoginOtpDto,
    @Req() request: Request,
  ) {
    const user = await this.auth.verifyCredentials({
      email: dto.email,
      password: dto.password,
    });

    const ip = this.extractClientIp(request);

    await this.otpService.verifyOtp(
      {
        email: dto.email,
        code: dto.code,
        purpose: 'login',
      },
      ip,
    );

    await this.otpService.consumeVerifiedOtp(
      user.email,
      'login',
    );

    return this.auth.completeLogin(user);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate the token pair (60s grace replay, reuse detection)' })
  refresh(
    @CurrentUser() payload: JwtRefreshPayload,
    @Body() dto: RefreshTokenDto,
  ) {
    return this.auth.refresh(payload, dto.refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke the presented refresh token (idempotent)' })
  async logout(@Body() dto: RefreshTokenDto): Promise<void> {
    await this.auth.logout(dto.refreshToken);
  }

  @Public()
  @Get('google/enabled')
  googleEnabled() {
    return { enabled: this.config.get<boolean>('auth.google.enabled') ?? false };
  }

  @Public()
  @UseGuards(GoogleAuthGuard)
  @Get('google')
  @ApiOperation({ summary: 'Start the Google OAuth 2.0 handshake' })
  google(@Res() _res: Response): void {
    // The guard redirects to Google; nothing to do here.
  }

  @Public()
  @UseGuards(GoogleAuthGuard)
  @Get('google/callback')
  @ApiOperation({ summary: 'Google redirects here; issues an exchange code' })
  async googleCallback(
    @Req() req: RequestWithUser,
    @Res() res: Response,
  ): Promise<void> {
    const userId = req.user?.id;
    if (!userId) {
      res.redirect(`${this.webOrigin()}/auth/callback`);
      return;
    }
    const code = await this.exchangeCodes.issue(userId);
    res.redirect(
      `${this.webOrigin()}/auth/callback?code=${encodeURIComponent(code)}`,
    );
  }

  @Public()
  @Post('exchange')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Consume the one-time OAuth code for a token pair (optional role choice)',
  })
  exchange(@Body() dto: ExchangeCodeDto) {
    return this.auth.exchange(dto.code, dto.role);
  }

  @Get('me')
  @ApiOperation({ summary: 'Sanitized profile of the authenticated user' })
  me(@CurrentUser() payload: JwtAccessPayload) {
    return this.auth.me(payload);
  }

  @Roles('admin')
  @Get('admin/ping')
  @ApiOperation({ summary: 'RBAC smoke target — admin role required' })
  adminPing() {
    return { ok: true, scope: 'admin' };
  }

  @Roles('admin')
  @Patch('admin/password')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change the current administrator password' })
  changeAdminPassword(
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: ChangeAdminPasswordDto,
  ) {
    return this.auth.changeAdminPassword(user, dto.oldPassword, dto.newPassword);
  }

  private extractClientIp(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
      const first = forwarded.split(',')[0]?.trim();
      if (first) return first;
    }
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }

  private webOrigin(): string {
    return (this.config.get<string>('app.webOrigin') ?? '').replace(/\/+$/, '');
  }
}