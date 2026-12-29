import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { EmailService } from '../src/modules/email/email.service';

type ConfigValues = Record<string, string | undefined>;

function createConfig(values: ConfigValues): ConfigService {
  return {
    get: (key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
  } as unknown as ConfigService;
}

const message = {
  to: 'volunteer@example.com',
  subject: 'Your verification code',
  text: 'Your code is 123456',
  html: '<p>Your code is 123456</p>',
};

describe('EmailService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('refuses to send and reports unconfigured without HTTP credentials', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new EmailService(createConfig({}));

    expect(service.isConfigured()).toBe(false);
    await expect(service.sendEmail(message)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends through the Resend HTTP API', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue({ ok: true, status: 200, text: async () => '' });
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new EmailService(
      createConfig({
        EMAIL_PROVIDER: 'resend',
        EMAIL_API_KEY: 're_test_key',
        EMAIL_FROM: 'admin@lightforvolunteer.org',
        EMAIL_FROM_NAME: 'Light For Volunteer',
      }),
    );

    expect(service.isConfigured()).toBe(true);
    await service.sendEmail(message);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe('https://api.resend.com/emails');
    expect(call[1].method).toBe('POST');
    expect(call[1].headers).toEqual({
      Authorization: 'Bearer re_test_key',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(call[1].body as string)).toEqual({
      from: 'Light For Volunteer <admin@lightforvolunteer.org>',
      to: ['volunteer@example.com'],
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  });

  it('sends through the Brevo HTTP API', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue({ ok: true, status: 201, text: async () => '' });
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new EmailService(
      createConfig({
        EMAIL_PROVIDER: 'brevo',
        EMAIL_API_KEY: 'xkeysib-test-key',
        EMAIL_FROM: 'admin@lightforvolunteer.org',
        EMAIL_FROM_NAME: 'Light For Volunteer',
      }),
    );

    await service.sendEmail(message);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe('https://api.brevo.com/v3/smtp/email');
    expect(call[1].method).toBe('POST');
    expect(call[1].headers).toEqual({
      'api-key': 'xkeysib-test-key',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });
    expect(JSON.parse(call[1].body as string)).toEqual({
      sender: {
        email: 'admin@lightforvolunteer.org',
        name: 'Light For Volunteer',
      },
      to: [{ email: 'volunteer@example.com' }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    });
  });

  it('throws a generic error and redacts the API key when the provider rejects a message', async () => {
    const errorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => 'Invalid API key re_secret_key',
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new EmailService(
      createConfig({
        EMAIL_PROVIDER: 'resend',
        EMAIL_API_KEY: 're_secret_key',
        EMAIL_FROM: 'admin@lightforvolunteer.org',
      }),
    );

    await expect(service.sendEmail(message)).rejects.toThrow(
      'Unable to send email',
    );
    const logged = errorSpy.mock.calls
      .map((args) => args.map((arg) => String(arg)).join(' '))
      .join('\n');
    expect(logged).not.toContain('re_secret_key');
    expect(logged).toContain('[redacted]');
  });

  it('throws a generic error when the provider request cannot be sent', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const fetchMock = jest.fn().mockRejectedValue(new Error('network timeout'));
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new EmailService(
      createConfig({
        EMAIL_PROVIDER: 'brevo',
        EMAIL_API_KEY: 'xkeysib-test-key',
        EMAIL_FROM: 'admin@lightforvolunteer.org',
      }),
    );

    await expect(service.sendEmail(message)).rejects.toThrow(
      'Unable to send email',
    );
  });
});
