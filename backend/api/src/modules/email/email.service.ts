import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, {Transporter} from "nodemailer";

@Injectable()
export class EmailService{
  private readonly logger = new Logger(EmailService.name);

  private readonly transporter : Transporter | null;

  constructor(private readonly configService : ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const secure = this.configService.get<boolean>('SMTP_SECURE', false);
    const user = this.configService.get<string>('EMAIL_USER');
    const pass = this.configService.get<string>('EMAIL_PASS');

    this.transporter = host? nodemailer.createTransport({
      host, port, secure, ...(user && pass ? {auth: {user, pass}} : {}),
    }) : null;
  }

  async sendEmail(params : {to : string, subject : string, text : string, html : string}) : Promise<void> {
    if(!this.transporter){
      throw new ServiceUnavailableException("Email service is not configured");
    }

    const from = this.configService.get<string>('EMAIL_USER');

    if(!from){
      throw new ServiceUnavailableException("Email sender address is not configured");
    }

    try{
      await this.transporter.sendMail({
        from, to : params.to, subject : params.subject, text : params.text, html : params.html
      });
    }catch(err){
      this.logger.error(`Failed to send email to ${params.to}`, err instanceof Error? err.stack : String(err));

      throw new ServiceUnavailableException("Unable to send email");
    }
  }
}