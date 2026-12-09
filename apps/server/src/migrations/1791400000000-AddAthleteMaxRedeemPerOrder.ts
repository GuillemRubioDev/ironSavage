import {MigrationInterface, QueryRunner} from "typeorm";

// Tope propio de canje de puntos por pedido de cada atleta (Athlete.maxRedeemPerOrder, en céntimos; NULL = sin tope).
export class AddAthleteMaxRedeemPerOrder1791400000000 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "athlete" ADD "maxRedeemPerOrder" integer`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "athlete" DROP COLUMN "maxRedeemPerOrder"`, undefined);
   }

}
