import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrganisationVerificationNotificationTypes1797465600000
  implements MigrationInterface
{
  name = 'AddOrganisationVerificationNotificationTypes1797465600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "notification_type_enum"
      ADD VALUE IF NOT EXISTS 'membership_request'
    `);

    await queryRunner.query(`
      ALTER TYPE "notification_type_enum"
      ADD VALUE IF NOT EXISTS 'organisation_verified'
    `);

    await queryRunner.query(`
      ALTER TYPE "notification_type_enum"
      ADD VALUE IF NOT EXISTS 'organisation_rejected'
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL does not support directly removing enum values.
  }
}