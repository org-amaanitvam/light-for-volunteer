import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOtps1796083200000 implements MigrationInterface {
  name = 'CreateOtps1796083200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "otps" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" varchar(255) NOT NULL,
        "purpose" varchar(50) NOT NULL,
        "code_hash" varchar(255) NOT NULL,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "attempts" integer NOT NULL DEFAULT 0,
        "verified_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

        CONSTRAINT "PK_otps_id"
          PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_otps_email_purpose"
      ON "otps" ("email", "purpose")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_otps_expires_at"
      ON "otps" ("expires_at")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_otps_expires_at"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_otps_email_purpose"
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS "otps"
    `);
  }
}
