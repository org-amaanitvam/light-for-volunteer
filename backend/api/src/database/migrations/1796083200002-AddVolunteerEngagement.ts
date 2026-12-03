import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVolunteerEngagement1796083200002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE opportunities ADD COLUMN published_at timestamptz');
    await queryRunner.query(`
      CREATE TABLE volunteer_recommendation_preferences (
        user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        available_hours int,
        email_digest boolean NOT NULL DEFAULT false,
        whatsapp_phone varchar(16) UNIQUE,
        whatsapp_link_hash varchar(64) UNIQUE,
        whatsapp_link_expires timestamptz,
        email_week text,
        whatsapp_week text
      )
    `);
    await queryRunner.query('CREATE TABLE whatsapp_message_receipts (message_sid varchar(34) PRIMARY KEY)');
    await queryRunner.query(`
      CREATE UNIQUE INDEX notifications_unique_drive_invitation
      ON notifications (user_id, reference_id)
      WHERE reference_type = 'drive_invitation'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX notifications_unique_drive_invitation');
    await queryRunner.query('DROP TABLE whatsapp_message_receipts');
    await queryRunner.query('DROP TABLE volunteer_recommendation_preferences');
    await queryRunner.query('ALTER TABLE opportunities DROP COLUMN published_at');
  }
}
