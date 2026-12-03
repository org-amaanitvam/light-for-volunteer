import { createHmac, timingSafeEqual } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApplicationsService } from '../applications/applications.service';
import { EngagementService } from './engagement.service';

@Injectable()
export class WhatsAppService {
  constructor(
    private readonly config: ConfigService,
    private readonly engagement: EngagementService,
    private readonly applications: ApplicationsService,
  ) {}

  async receive(signature: string | undefined, form: Record<string, string>) {
    const secret = this.config.get<string>('TWILIO_AUTH_TOKEN');
    const url = this.config.get<string>('TWILIO_WEBHOOK_URL');
    const from = this.config.get<string>('TWILIO_WHATSAPP_FROM');
    if (!secret || !url || !from || !signature || !form ||
        Object.values(form).some((value) => typeof value !== 'string')) {
      throw new ForbiddenException('Invalid WhatsApp webhook');
    }
    const signed = Object.keys(form).sort().reduce((value, key) => value + key + form[key], url);
    const expected = createHmac('sha1', secret).update(signed).digest();
    const received = Buffer.from(signature, 'base64');
    if (received.length !== expected.length || !timingSafeEqual(received, expected) || form.To !== from) {
      throw new ForbiddenException('Invalid WhatsApp webhook');
    }

    const phone = /^whatsapp:(\+[1-9]\d{7,14})$/.exec(form.From ?? '')?.[1];
    if (!phone) throw new ForbiddenException('Invalid WhatsApp sender');
    if (!/^SM[a-f0-9]{32}$/i.test(form.MessageSid ?? '')) throw new ForbiddenException('Missing message ID');
    if (!(await this.engagement.claimWhatsAppMessage(form.MessageSid!))) return null;
    const body = (form.Body ?? '').trim();
    const code = /^LINK ([\w-]{24})$/i.exec(body)?.[1];
    if (code) {
      const linked = await this.engagement.linkWhatsApp(code, phone);
      return linked ? 'WhatsApp linked. Reply STOP to turn off alerts and unlink this number.' : 'This linking code expired or this number is already linked.';
    }
    const linked = await this.engagement.getLinkedVolunteer(phone);
    if (/^STOP$/i.test(body)) {
      if (linked) await this.engagement.unlinkWhatsApp(linked.user_id);
      return 'WhatsApp alerts are off.';
    }
    if (!linked) return 'Link WhatsApp from your Light for Volunteer dashboard first.';

    const apply = /^APPLY ([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})(?:\s+([\s\S]+))?$/i.exec(body);
    const opportunityId = apply?.[1];
    if (!opportunityId) return 'To apply, reply APPLY followed by the drive ID from your alert. Reply STOP to unsubscribe.';
    try {
      await this.applications.create(linked.user_id, {
        opportunityId,
        pitchText: apply?.[2]?.trim().slice(0, 2000) || 'I would like to volunteer for this drive.',
      });
      return 'Your application was received. Check your volunteer dashboard for updates.';
    } catch (error) {
      if (error instanceof ConflictException) return 'You already applied to this drive.';
      if (error instanceof NotFoundException || error instanceof BadRequestException) return 'This drive is no longer accepting applications.';
      throw error;
    }
  }
}
