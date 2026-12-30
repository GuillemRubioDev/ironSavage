import {MigrationInterface, QueryRunner} from "typeorm";

// Diseños de los banners de portada: clásico, carrusel de sabores de un producto y
// «wave» (fondo negro con titular enorme y cifras). Ver plugins/banners/banner.entity.ts.
export class AddBannerDesigns1791500000000 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "banner" ADD "design" character varying NOT NULL DEFAULT 'classic', ADD "productId" integer, ADD "stat1Value" character varying, ADD "stat1LabelEs" character varying, ADD "stat1LabelEn" character varying, ADD "stat2Value" character varying, ADD "stat2LabelEs" character varying, ADD "stat2LabelEn" character varying, ADD "stat3Value" character varying, ADD "stat3LabelEs" character varying, ADD "stat3LabelEn" character varying`, undefined);
        await queryRunner.query(`ALTER TABLE "banner" ADD CONSTRAINT "FK_35bd5d17d0b6e6e168e89d4e03f" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE NO ACTION`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "banner" DROP CONSTRAINT "FK_35bd5d17d0b6e6e168e89d4e03f"`, undefined);
        await queryRunner.query(`ALTER TABLE "banner" DROP COLUMN "design", DROP COLUMN "productId", DROP COLUMN "stat1Value", DROP COLUMN "stat1LabelEs", DROP COLUMN "stat1LabelEn", DROP COLUMN "stat2Value", DROP COLUMN "stat2LabelEs", DROP COLUMN "stat2LabelEn", DROP COLUMN "stat3Value", DROP COLUMN "stat3LabelEs", DROP COLUMN "stat3LabelEn"`, undefined);
   }

}
