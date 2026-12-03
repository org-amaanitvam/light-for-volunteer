import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../modules/users/entities/user.entity';

@Entity('volunteer_recommendation_preferences')
export class VolunteerRecommendationPreference {
  @PrimaryColumn('uuid')
  user_id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'int', nullable: true })
  available_hours: number | null;

  @Column({ default: false })
  email_digest: boolean;

  @Column({ type: 'varchar', length: 16, nullable: true, unique: true })
  whatsapp_phone: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  whatsapp_link_hash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  whatsapp_link_expires: Date | null;

  @Column({ type: 'text', nullable: true })
  email_week: string | null;

  @Column({ type: 'text', nullable: true })
  whatsapp_week: string | null;
}

@Entity('whatsapp_message_receipts')
export class WhatsAppMessageReceipt {
  @PrimaryColumn({ type: 'varchar', length: 34 })
  message_sid: string;
}
