import { IsEmail, IsIn, IsNotEmpty } from 'class-validator';

export const OTP_PURPOSES = [
  'registration',
  'password_reset',
  'email_change',
] as const;

export class SendOtpDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsIn(OTP_PURPOSES)
  purpose: (typeof OTP_PURPOSES)[number];
}
