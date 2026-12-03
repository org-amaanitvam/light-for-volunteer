import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAttendanceAndMicroTasks1796083200001 implements MigrationInterface {
  name = 'AddAttendanceAndMicroTasks1796083200001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "opportunities" ADD COLUMN "micro_task" boolean NOT NULL DEFAULT false');
    await queryRunner.query('ALTER TABLE "applications" ADD COLUMN "work_submission" text, ADD COLUMN "verification_method" varchar(24)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "applications" DROP COLUMN "verification_method", DROP COLUMN "work_submission"');
    await queryRunner.query('ALTER TABLE "opportunities" DROP COLUMN "micro_task"');
  }
}
