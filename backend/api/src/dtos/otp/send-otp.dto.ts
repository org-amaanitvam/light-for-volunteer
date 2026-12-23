import { IsEmail, IsIn, IsNotEmpty } from 'class-validator';

export const OTP_PURPOSES = [
  'registration',
  'password_reset',
  'email_change',
  'login',
] as const;

export class SendOtpDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsIn(OTP_PURPOSES)
  purpose: (typeof OTP_PURPOSES)[number];
}
