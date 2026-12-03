import { 
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn 
} from 'typeorm';
import { Opportunity } from './opportunity.entity';
import { User } from '../../modules/users/entities/user.entity';
import { ApplicationStatus } from '../enums/application-status.enum';

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Opportunity, opportunity => opportunity.applications,{ onDelete: 'CASCADE' })
  @JoinColumn({ name: 'opportunity_id' })
  opportunity: Opportunity;

  @ManyToOne(() => User,{ onDelete: 'CASCADE' })
  @JoinColumn({ name: 'volunteer_id' })
  volunteer: User;

  @Column({ type: 'text' })
  pitch_text: string;

  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.APPLIED })
  status: ApplicationStatus;

  @CreateDateColumn()
  applied_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'int', default: 0 })
  completed_hours: number;

  @Column({ type: 'text', nullable: true })
  work_submission: string | null;

  @Column({ type: 'varchar', length: 24, nullable: true })
  verification_method: 'qr_check_in' | 'micro_task_review' | null;
}
