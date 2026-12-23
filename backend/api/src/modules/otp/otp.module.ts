import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Otp } from '../../database/entities/otp.entity';
import { EmailModule } from '../email/email.module';
import { AuthModule } from '../auth/auth.module';

import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { forwardRef } from '@nestjs/common';



@Module({
   imports: [
   TypeOrmModule.forFeature([Otp]),
    EmailModule,
   forwardRef(() => AuthModule),
  ],
  controllers: [OtpController],
  providers: [OtpService],
  exports: [OtpService],
})
export class OtpModule {}