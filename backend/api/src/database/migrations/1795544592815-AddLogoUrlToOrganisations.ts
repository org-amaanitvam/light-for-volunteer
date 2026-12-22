
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLogoUrlToOrganisations1795544592815
    implements MigrationInterface {

    name = 'AddLogoUrlToOrganisations1795544592815';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
      ALTER TABLE "organisations"
      ADD COLUMN "logo_url" varchar;
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
      ALTER TABLE "organisations"
      DROP COLUMN "logo_url";
    `);
    }
}
