import { IsEmail, IsNotEmpty, Matches } from 'class-validator';

export class LoginOtpDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  password: string;

  @IsNotEmpty()
  @Matches(/^\d{6}$/, {
    message: 'OTP must contain exactly 6 digits',
  })
  code: string;
}