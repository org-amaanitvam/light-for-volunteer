import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Otp } from '../../database/entities/otp.entity';
import { EmailModule } from '../email/email.module';

import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Otp]),
    EmailModule,
  ],
  controllers: [OtpController],
  providers: [OtpService],
  exports: [OtpService],
})
export class OtpModule {}
