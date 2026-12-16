import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { Opportunity } from '../../database/entities/opportunity.entity';
import { VolunteerRecommendationPreference as Preference } from '../../database/entities/volunteer-recommendation-preference.entity';
import { LocationType } from '../../database/enums/location-type.enum';
import { OpportunityStatus } from '../../database/enums/opportunity-status.enum';
import { EmailService } from '../email/email.service';
import { User } from '../users/entities/user.entity';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const normalize = (value: string) => value.trim().toLowerCase();
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
);

function estimatedHours(duration: string | null) {
  const match = duration?.trim().match(/^(?:up to )?(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i);
  if (!match) return null;
  return Number(match[1]) / ((match[2] ?? '').toLowerCase().startsWith('m') ? 60 : 1);
}

@Injectable()
export class EngagementService {
  private readonly logger = new Logger(EngagementService.name);

  constructor(
    @InjectRepository(Opportunity) private readonly opportunities: Repository<Opportunity>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Preference) private readonly preferences: Repository<Preference>,
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  async getPreferences(userId: string) {
    const saved = await this.preferences.findOneBy({ user_id: userId });
    return {
      availableHours: saved?.available_hours ?? null,
      emailDigest: saved?.email_digest ?? false,
      whatsappLinked: Boolean(saved?.whatsapp_phone),
      whatsappAvailable: Boolean(this.config.get('TWILIO_WHATSAPP_FROM') && this.config.get('TWILIO_WEBHOOK_URL') && this.config.get('TWILIO_AUTH_TOKEN')),
    };
  }

  async updatePreferences(userId: string, availableHours: number | null, emailDigest: boolean) {
    await this.preferences.upsert({ user_id: userId, available_hours: availableHours, email_digest: emailDigest }, ['user_id']);
    return this.getPreferences(userId);
  }

  async createWhatsAppLink(userId: string) {
    const from = this.config.get<string>('TWILIO_WHATSAPP_FROM');
    if (!(await this.getPreferences(userId)).whatsappAvailable || !from || !/^whatsapp:\+[1-9]\d{7,14}$/.test(from)) {
      throw new ServiceUnavailableException('WhatsApp is not configured');
    }
    const code = randomBytes(18).toString('base64url');
    await this.preferences.upsert({
      user_id: userId,
      whatsapp_link_hash: hash(code),
      whatsapp_link_expires: new Date(Date.now() + 10 * 60 * 1000),
    }, ['user_id']);
    return { url: `https://wa.me/${from.slice('whatsapp:+'.length)}?text=${encodeURIComponent(`LINK ${code}`)}` };
  }

  async linkWhatsApp(code: string, phone: string) {
    try {
      const result = await this.preferences.update({
        whatsapp_link_hash: hash(code),
        whatsapp_link_expires: MoreThan(new Date()),
      }, { whatsapp_phone: phone, whatsapp_link_hash: null, whatsapp_link_expires: null });
      return Boolean(result.affected);
    } catch (error) {
      if ((error as { code?: string }).code === '23505') return false;
      throw error;
    }
  }

  async unlinkWhatsApp(userId: string) {
    await this.preferences.update({ user_id: userId }, {
      whatsapp_phone: null, whatsapp_link_hash: null, whatsapp_link_expires: null,
    });
  }

  async claimWhatsAppMessage(messageId: string) {
    const rows = await this.preferences.query<{ message_sid: string }[]>(
      'INSERT INTO whatsapp_message_receipts (message_sid) VALUES ($1) ON CONFLICT DO NOTHING RETURNING message_sid',
      [messageId],
    );
    return rows.length > 0;
  }

  async getLinkedVolunteer(phone: string) {
    return this.preferences.findOneBy({ whatsapp_phone: phone, user: { role: 'volunteer' } });
  }

  async recommendations(userId: string, since?: Date) {
    const [user, preference] = await Promise.all([
      this.users.findOne({ where: { id: userId, role: 'volunteer' }, relations: { volunteerProfile: true } }),
      this.preferences.findOneBy({ user_id: userId }),
    ]);
    if (!user) throw new NotFoundException('Volunteer account not found');
    const query = this.opportunities.createQueryBuilder('opp')
      .where('opp.status = :status', { status: OpportunityStatus.LIVE })
      .andWhere('(opp.deadline IS NULL OR opp.deadline >= CURRENT_DATE)')
      .andWhere('NOT EXISTS (SELECT 1 FROM applications a WHERE a.opportunity_id = opp.id AND a.volunteer_id = :userId)', { userId })
      .orderBy('opp.created_at', 'DESC');
    if (since) query.andWhere('COALESCE(opp.published_at, opp.created_at) >= :since', { since });
    const skills = new Set((user.volunteerProfile?.skills ?? []).map(normalize).filter(Boolean));
    const city = normalize(user.city ?? '');
    const availability = preference?.available_hours;

    const ranked: { id: string; title: string; city: string | null; duration: string | null; reasons: string[]; score: number }[] = [];
    for (const opportunity of await query.getMany()) {
      const sameCity = Boolean(city && normalize(opportunity.city ?? '') === city);
      const remote = opportunity.location_type === LocationType.REMOTE;
      const matchingSkills = (opportunity.skills_required ?? []).filter((skill) => skills.has(normalize(skill)));
      const hours = estimatedHours(opportunity.duration);
      if (availability != null && hours != null && hours > availability) continue;
      if (city && opportunity.city && !sameCity && !remote) continue;
      const fitsTime = availability != null && hours != null;
      const reasons = [
        ...(matchingSkills.length ? [`Skills: ${matchingSkills.join(', ')}`] : []),
        ...(sameCity ? ['In your city'] : remote ? ['Remote'] : []),
        ...(fitsTime ? ['Fits your availability'] : []),
      ];
      const score = matchingSkills.length * 3 + (sameCity ? 3 : 0) + (remote ? 1 : 0) + (fitsTime ? 2 : 0);
      if (score > 0) ranked.push({ id: opportunity.id, title: opportunity.title, city: opportunity.city, duration: opportunity.duration, reasons, score });
    }
    return ranked.sort((a, b) => b.score - a.score).slice(0, 6);
  }

  @Cron('0 9 * * 1', { timeZone: 'Asia/Kolkata', waitForCompletion: true })
  async sendWeeklyRecommendations() {
    const emailEnabled = Boolean(this.config.get('SMTP_HOST') && this.config.get('EMAIL_USER'));
    const from = this.config.get<string>('TWILIO_WHATSAPP_FROM');
    const account = this.config.get<string>('TWILIO_ACCOUNT_SID');
    const auth = this.config.get<string>('TWILIO_AUTH_TOKEN');
    const template = this.config.get<string>('TWILIO_WHATSAPP_TEMPLATE_SID');
    const whatsappEnabled = Boolean(from && account && auth && template);
    if (!emailEnabled && !whatsappEnabled) return;
    const origin = this.config.getOrThrow<string>('WEB_ORIGIN').replace(/\/$/, '');
    const now = new Date();
    const week = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const since = new Date(now.getTime() - WEEK_MS);
    // A database claim prevents duplicate sends when more than one API instance runs this job.
    const rows = await this.preferences.createQueryBuilder('p')
      .innerJoinAndSelect('p.user', 'user', 'user.role = :role', { role: 'volunteer' })
      .where('(p.email_digest = true AND :email) OR (p.whatsapp_phone IS NOT NULL AND :whatsapp)', {
        email: emailEnabled, whatsapp: whatsappEnabled,
      }).getMany();
    for (const row of rows) {
      try {
        const matches = await this.recommendations(row.user_id, since);
        const best = matches[0];
        if (!best) continue;
        if (emailEnabled && row.email_digest && await this.claim(row, 'email_week', week)) {
          const links = matches.map((item) => ({ title: item.title, url: `${origin}/opportunities/${item.id}` }));
          const settings = `${origin}/volunteer/dashboard`;
          const text = ['This week’s recommended drives', '', ...links.map(({ title, url }) => `${title}: ${url}`), '', `Manage delivery preferences: ${settings}`].join('\n');
          const html = `<h1>This week’s recommended drives</h1><ul>${links.map(({ title, url }) => `<li><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></li>`).join('')}</ul><p><a href="${escapeHtml(settings)}">Manage delivery preferences</a></p>`;
          await this.email.sendEmail({ to: row.user.email, subject: 'Your weekly Light for Volunteer recommendations', text, html })
            .catch(() => this.logger.warn('A weekly email delivery failed'));
        }
        if (whatsappEnabled && row.whatsapp_phone && await this.claim(row, 'whatsapp_week', week)) {
          const variables = { '1': best.title.replace(/\s+/g, ' ').trim().slice(0, 120), '2': best.id };
          const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(account!)}/Messages.json`, {
            method: 'POST',
            headers: { Authorization: `Basic ${Buffer.from(`${account}:${auth}`).toString('base64')}` },
            body: new URLSearchParams({
              From: from!, To: `whatsapp:${row.whatsapp_phone}`, ContentSid: template!, ContentVariables: JSON.stringify(variables),
            }),
            signal: AbortSignal.timeout(10_000),
          });
          if (!response.ok) this.logger.warn(`WhatsApp alert rejected with HTTP ${response.status}`);
        }
      } catch {
        this.logger.warn('Could not process a weekly recommendation delivery');
      }
    }
  }

  private async claim(row: Preference, field: 'email_week' | 'whatsapp_week', week: string) {
    const query = this.preferences.createQueryBuilder().update().set({ [field]: week })
      .where('user_id = :id', { id: row.user_id }).andWhere(`${field} IS DISTINCT FROM :week`, { week });
    if (field === 'email_week') query.andWhere('email_digest = true');
    else query.andWhere('whatsapp_phone = :phone', { phone: row.whatsapp_phone });
    return Boolean((await query.execute()).affected);
  }
}
