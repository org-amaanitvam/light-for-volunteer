import { IsEmail, IsIn, IsNotEmpty, Matches} from 'class-validator';
import { OTP_PURPOSES } from './send-otp.dto';

export class VerifyOtpDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @Matches(/^\d{6}$/, {
    message: 'OTP must contain exactly 6 digits',
  })
  code: string;

  @IsNotEmpty()
  @IsIn(OTP_PURPOSES)
  purpose: (typeof OTP_PURPOSES)[number];
}
