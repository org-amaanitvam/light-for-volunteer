import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type EmailProvider = 'resend' | 'brevo';

export interface SendEmailParams {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const EMAIL_API_TIMEOUT_MS = 10_000;

/**
 * Sends transactional email through an HTTPS email API (Resend or Brevo).
 * Render Free blocks outbound SMTP ports 25, 465, and 587, so the API never
 * opens an SMTP connection.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly provider: EmailProvider | null;
  private readonly apiKey: string;
  private readonly fromEmail: string;
  private readonly fromName: string;

  constructor(private readonly configService: ConfigService) {
    const provider = (this.configService.get<string>('EMAIL_PROVIDER') ?? '')
      .trim()
      .toLowerCase();
    this.provider = provider === 'resend' || provider === 'brevo' ? provider : null;
    this.apiKey = (this.configService.get<string>('EMAIL_API_KEY') ?? '').trim();
    this.fromEmail = (this.configService.get<string>('EMAIL_FROM') ?? '').trim();
    this.fromName = (this.configService.get<string>('EMAIL_FROM_NAME') ?? '').trim();
  }

  isConfigured(): boolean {
    return Boolean(this.provider && this.apiKey && this.fromEmail);
  }

  async sendEmail(params: SendEmailParams): Promise<void> {
    if (!this.provider || !this.apiKey || !this.fromEmail) {
      throw new ServiceUnavailableException('Email service is not configured');
    }

    let response: Response;
    try {
      response =
        this.provider === 'resend'
          ? await this.sendViaResend(params)
          : await this.sendViaBrevo(params);
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${params.to}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException('Unable to send email');
    }

    if (!response.ok) {
      const details = (await response.text().catch(() => ''))
        .replaceAll(this.apiKey, '[redacted]')
        .slice(0, 500);
      this.logger.error(
        `Email provider ${this.provider} rejected message to ${params.to}: HTTP ${response.status}${details ? ` - ${details}` : ''}`,
      );
      throw new ServiceUnavailableException('Unable to send email');
    }
  }

  private async sendViaResend(params: SendEmailParams): Promise<Response> {
    return fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.fromName ? `${this.fromName} <${this.fromEmail}>` : this.fromEmail,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
      signal: AbortSignal.timeout(EMAIL_API_TIMEOUT_MS),
    });
  }

  private async sendViaBrevo(params: SendEmailParams): Promise<Response> {
    return fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          email: this.fromEmail,
          ...(this.fromName ? { name: this.fromName } : {}),
        },
        to: [{ email: params.to }],
        subject: params.subject,
        textContent: params.text,
        htmlContent: params.html,
      }),
      signal: AbortSignal.timeout(EMAIL_API_TIMEOUT_MS),
    });
  }
}
