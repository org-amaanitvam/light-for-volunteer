import {
  BadRequestException,
  Injectable,
  Inject,
  Logger,
  ServiceUnavailableException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';

import {
  createHmac,
  createHash,
  randomInt,
  timingSafeEqual,
} from 'crypto';

import type Redis from 'ioredis';
import { IsNull, MoreThan, Not, Repository } from 'typeorm';

import { Otp } from '../../database/entities/otp.entity';
import { EmailService } from '../email/email.service';

import { SendOtpDto } from '../../dtos/otp/send-otp.dto';
import { VerifyOtpDto } from '../../dtos/otp/verify-otp.dto';

import { REDIS_CLIENT } from '../auth/services/session.store';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  private readonly otpTtlSeconds: number;
  private readonly MAX_ATTEMPTS = 5;

  private readonly RESEND_LIMIT = 3;
  private readonly IP_LIMIT = 10;

  private readonly RATE_WINDOW_SECONDS = 600;
  private readonly LOCKOUT_SECONDS = 900;

  private readonly hashSecret: string;

  async consumeVerifiedOtp(email: string, purpose: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  const otp = await this.otpRepository.findOne({
    where: {
      email: normalizedEmail,
      purpose,
      verifiedAt: Not(IsNull()),
      expiresAt: MoreThan(new Date()),
    },
    order: {
      createdAt: 'DESC',
    },
  });

  if (!otp) {
    throw new BadRequestException(
      'Please verify your email with OTP before continuing',
    );
  }

  // Atomic delete: same verified OTP cannot be consumed twice.
  const result = await this.otpRepository
    .createQueryBuilder()
    .delete()
    .from(Otp)
    .where('id = :id', { id: otp.id })
    .andWhere('verified_at IS NOT NULL')
    .andWhere('expires_at > :now', { now: new Date() })
    .execute();

  if (result.affected !== 1) {
    throw new BadRequestException(
      'OTP is expired or has already been used',
    );
  }
}

  constructor(
    @InjectRepository(Otp)
    private readonly otpRepository: Repository<Otp>,

    private readonly emailService: EmailService,

    private readonly configService: ConfigService,

    @Inject(REDIS_CLIENT)
    private readonly redis: Redis | null,
  ) {
    const secret = this.configService.get<string>('OTP_HASH_SECRET');

    this.otpTtlSeconds =
      this.configService.get<number>('OTP_TTL_SECONDS', 300);

    if (!secret) {
      throw new Error('OTP_HASH_SECRET is not configured');
    }

    this.hashSecret = secret;
  }

  private getRedis(): Redis {
    if (!this.redis) {
      throw new ServiceUnavailableException(
        'OTP security service is temporarily unavailable',
      );
    }

    return this.redis;
  }

  private hashOtp(
    email: string,
    purpose: string,
    code: string,
  ): string {
    return createHmac('sha256', this.hashSecret)
      .update(`${email}:${purpose}:${code}`)
      .digest('hex');
  }

  private compareHashes(
    storedHash: string,
    submittedHash: string,
  ): boolean {
    const stored = Buffer.from(storedHash, 'hex');
    const submitted = Buffer.from(submittedHash, 'hex');

    if (stored.length !== submitted.length) {
      return false;
    }

    return timingSafeEqual(stored, submitted);
  }

  private createKeyHash(value: string): string {
    return createHash('sha256')
      .update(value)
      .digest('hex');
  }

  private async incrementCounter(
    key: string,
    ttlSeconds: number,
  ): Promise<number> {
    const redis = this.getRedis();

    const result = await redis.eval(
      `
        local count = redis.call('INCR', KEYS[1])

        if count == 1 then
          redis.call('EXPIRE', KEYS[1], ARGV[1])
        end

        return count
      `,
      1,
      key,
      ttlSeconds,
    );

    return Number(result);
  }

  private async enforceRateLimit(
  key: string,
  limit: number,
  message: string,
): Promise<void> {
  const redis = this.getRedis();

  const count = await this.incrementCounter(
    key,
    this.RATE_WINDOW_SECONDS,
  );

  if (count > limit) {
    const ttl = await redis.ttl(key);

    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message,
        retryAfter: Math.max(ttl, 1),
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

  private getAccountKey(
    email: string,
    purpose: string,
  ): string {
    const hash = this.createKeyHash(`${email}:${purpose}`);

    return `otp:account:${hash}`;
  }

  private async checkLockout(
  email: string,
  purpose: string,
): Promise<void> {
  const redis = this.getRedis();

  const lockKey = `${this.getAccountKey(email, purpose)}:lock`;

  const locked = await redis.exists(lockKey);

  if (locked) {
    const ttl = await redis.ttl(lockKey);

    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Account temporarily locked',
        retryAfter: ttl > 0 ? ttl : this.LOCKOUT_SECONDS,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

  private async recordFailedAttempt(
    email: string,
    purpose: string,
  ): Promise<number> {
    const redis = this.getRedis();

    const accountKey = this.getAccountKey(email, purpose);

    const attemptsKey = `${accountKey}:failures`;
    const lockKey = `${accountKey}:lock`;

    const attempts = await this.incrementCounter(
      attemptsKey,
      this.LOCKOUT_SECONDS,
    );

    if (attempts >= this.MAX_ATTEMPTS) {
      await redis.set(
        lockKey,
        '1',
        'EX',
        this.LOCKOUT_SECONDS,
      );

      await redis.del(attemptsKey);
    }

    return attempts;
  }

  private async resetFailedAttempts(
    email: string,
    purpose: string,
  ): Promise<void> {
    const redis = this.getRedis();

    const accountKey = this.getAccountKey(email, purpose);

    await redis.del(
      `${accountKey}:failures`,
      `${accountKey}:lock`,
    );
  }

  async sendOtp(dto: SendOtpDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    const purpose = dto.purpose;

    await this.checkLockout(email, purpose);

    const ipHash = this.createKeyHash(ip);

    await this.enforceRateLimit(
      `otp:ip:send:${ipHash}`,
      this.IP_LIMIT,
      'Too many OTP requests from this IP. Try again later.',
    );

    const emailHash = this.createKeyHash(
      `${email}:${purpose}`,
    );

    await this.enforceRateLimit(
      `otp:resend:${emailHash}`,
      this.RESEND_LIMIT,
      'OTP resend limit exceeded. Try again after 10 minutes.',
    );

    // Invalidate previous unused OTP.
    await this.otpRepository.update(
      {
        email,
        purpose,
        verifiedAt: IsNull(),
      },
      {
        expiresAt: new Date(),
      },
    );

    const code = randomInt(100000, 1000000).toString();

    const otp = this.otpRepository.create({
      email,
      purpose,
      codeHash: this.hashOtp(email, purpose, code),
      expiresAt: new Date(
        Date.now() + this.otpTtlSeconds * 1000,
      ),
      attempts: 0,
      verifiedAt: null,
    });

    const savedOtp = await this.otpRepository.save(otp);

    try {
      await this.emailService.sendEmail({
        to: email,
        subject: 'Your verification code',
        text: `Your verification code is ${code}. It expires in 5 minutes.`,
        html: `
          <div style="font-family: Arial, sans-serif;">
            <h2>Email verification</h2>
            <p>Your verification code is:</p>
            <h1 style="letter-spacing: 8px;">${code}</h1>
            <p>This code expires in 5 minutes.</p>
            <p>If you did not request this code, ignore this email.</p>
          </div>
        `,
      });
    } catch (error) {
      await this.otpRepository.delete(savedOtp.id);

      this.logger.error(
        `OTP email delivery failed for ${email}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new ServiceUnavailableException(
        'Unable to send verification email',
      );
    }

    return {
      message: 'OTP sent successfully',
      expiresIn: this.otpTtlSeconds,
    };
  }

  async verifyOtp(dto: VerifyOtpDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    const purpose = dto.purpose;

    await this.checkLockout(email, purpose);

    const ipHash = this.createKeyHash(ip);

    await this.enforceRateLimit(
      `otp:ip:verify:${ipHash}`,
      this.IP_LIMIT,
      'Too many OTP verification requests from this IP.',
    );

    const otp = await this.otpRepository.findOne({
      where: {
        email,
        purpose,
        verifiedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (!otp) {
      throw new BadRequestException(
        'OTP not found or already used',
      );
    }

    if (otp.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('OTP has expired');
    }

    if (otp.attempts >= this.MAX_ATTEMPTS) {
      throw new BadRequestException(
        'Maximum verification attempts exceeded',
      );
    }

    const submittedHash = this.hashOtp(
      email,
      purpose,
      dto.code,
    );

    const isValid = this.compareHashes(
      otp.codeHash,
      submittedHash,
    );

    if (!isValid) {
      otp.attempts += 1;

      await this.otpRepository.save(otp);

      const failures = await this.recordFailedAttempt(
        email,
        purpose,
      );

      if (failures >= this.MAX_ATTEMPTS) {
        throw new HttpException(
          'Account temporarily locked for 15 minutes',
        HttpStatus.TOO_MANY_REQUESTS,
);
      }

      throw new BadRequestException('Invalid OTP');
    }

    otp.verifiedAt = new Date();

    await this.otpRepository.save(otp);

    await this.resetFailedAttempts(email, purpose);

    return {
      message: 'OTP verified successfully',
      verified: true,
      purpose,
    };
  }
}