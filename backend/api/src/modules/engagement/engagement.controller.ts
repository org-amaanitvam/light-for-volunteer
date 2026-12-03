import { Body, Controller, Delete, Get, Header, Headers, HttpCode, Post, Put } from '@nestjs/common';
import { IsBoolean, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { EngagementService } from './engagement.service';
import { WhatsAppService } from './whatsapp.service';

class RecommendationPreferencesDto {
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(168)
  availableHours: number | null;

  @IsBoolean()
  emailDigest: boolean;
}

@Controller('engagement')
export class EngagementController {
  constructor(private readonly engagement: EngagementService, private readonly whatsapp: WhatsAppService) {}

  @Roles('volunteer')
  @Get('recommendations')
  recommendations(@CurrentUser('sub') userId: string) {
    return this.engagement.recommendations(userId);
  }

  @Roles('volunteer')
  @Get('preferences')
  preferences(@CurrentUser('sub') userId: string) {
    return this.engagement.getPreferences(userId);
  }

  @Roles('volunteer')
  @Put('preferences')
  updatePreferences(@CurrentUser('sub') userId: string, @Body() body: RecommendationPreferencesDto) {
    return this.engagement.updatePreferences(userId, body.availableHours, body.emailDigest);
  }

  @Roles('volunteer')
  @Post('whatsapp/link')
  createWhatsAppLink(@CurrentUser('sub') userId: string) {
    return this.engagement.createWhatsAppLink(userId);
  }

  @Roles('volunteer')
  @Delete('whatsapp/link')
  @HttpCode(204)
  unlinkWhatsApp(@CurrentUser('sub') userId: string) {
    return this.engagement.unlinkWhatsApp(userId);
  }

  @Public()
  @Post('whatsapp/webhook')
  @HttpCode(200)
  @Header('Content-Type', 'text/xml; charset=utf-8')
  async receiveWhatsApp(@Headers('x-twilio-signature') signature: string | undefined, @Body() form: Record<string, string>) {
    const reply = await this.whatsapp.receive(signature, form);
    if (!reply) return '<?xml version="1.0" encoding="UTF-8"?><Response/>';
    const escaped = reply.replace(/[&<>]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]!);
    return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escaped}</Message></Response>`;
  }
}
