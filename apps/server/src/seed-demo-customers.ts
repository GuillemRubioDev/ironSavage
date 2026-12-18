import { randomBytes } from 'node:crypto';

import {
    bootstrapWorker,
    Customer,
    CustomerService,
    ID,
    isGraphQlErrorResult,
    Logger,
    RequestContext,
    RequestContextService,
    TransactionalConnection,
    User,
} from '@vendure/core';
import { CreateAddressInput } from '@vendure/common/lib/generated-types';
import { IsNull } from 'typeorm';

import { getAppEnv } from './app-environment';
import { AthleteService } from './plugins/athletes/athlete.service';
import { LoyaltyService } from './plugins/loyalty/loyalty.service';
import { config } from './vendure-config';

/**
 * Crea dos cuentas de ejemplo para probar la tienda en develop: un ATLETA con su
 * código y un CLIENTE normal, los dos con todos los datos (nombre, teléfono,
 * dirección de envío y facturación, contraseña, email verificado) y un saldo de
 * puntos para probar el canje:
 * - el atleta, 15.000 puntos (150 €), más que el tope de 20 € de los clientes,
 *   para comprobar que él puede pagar con puntos todos los productos;
 * - el cliente, 2.500 puntos (25 €), para comprobar que a él se le aplica el tope.
 *
 * Idempotente: si las cuentas ya existen, actualiza sus datos, no duplica
 * direcciones ni códigos y deja el saldo en la cifra indicada (con un ajuste
 * manual que se ve en el historial de puntos). No cambia la contraseña de una
 * cuenta que ya existía.
 *
 * No se ejecuta con APP_ENV=production salvo con `--allow-production`: son datos
 * de prueba.
 *
 * Contraseña: la de la variable DEMO_PASSWORD o, si no está, una aleatoria que se
 * muestra al final (guárdala en Bitwarden). Al crearlas con contraseña desde aquí,
 * Vendure las da por verificadas y no envía el email de verificación.
 */

const loggerCtx = 'SeedDemoCustomers';

interface DemoCustomer {
    firstName: string;
    lastName: string;
    emailAddress: string;
    phoneNumber: string;
    address: CreateAddressInput;
    /** Saldo de puntos con el que debe quedar la cuenta. */
    points: number;
}

const ATHLETE: DemoCustomer = {
    firstName: 'Laura',
    lastName: 'Atleta Demo',
    emailAddress: 'atleta.demo@example.com',
    phoneNumber: '+34 600 000 001',
    address: {
        fullName: 'Laura Atleta Demo',
        streetLine1: 'Carrer de Provença, 250',
        streetLine2: '3.º 2.ª',
        city: 'Barcelona',
        province: 'Barcelona',
        postalCode: '08008',
        countryCode: 'ES',
        phoneNumber: '+34 600 000 001',
        defaultShippingAddress: true,
        defaultBillingAddress: true,
    },
    points: 15000,
};

const ATHLETE_CODE = {
    code: 'LAURADEMO10',
    enabled: true,
    discountType: 'PERCENTAGE' as const,
    discountValue: 10,
    rewardType: 'PERCENTAGE' as const,
    rewardValue: 10,
};

const ATHLETE_NOTES = 'Cuenta de ejemplo creada por seed-demo-customers (develop). Halterofilia. 10 % de descuento y 10 % en puntos.';

const CUSTOMER: DemoCustomer = {
    firstName: 'Carlos',
    lastName: 'Cliente Demo',
    emailAddress: 'cliente.demo@example.com',
    phoneNumber: '+34 600 000 002',
    address: {
        fullName: 'Carlos Cliente Demo',
        streetLine1: 'Calle de Alcalá, 120',
        streetLine2: '1.º B',
        city: 'Madrid',
        province: 'Madrid',
        postalCode: '28009',
        countryCode: 'ES',
        phoneNumber: '+34 600 000 002',
        defaultShippingAddress: true,
        defaultBillingAddress: true,
    },
    points: 2500,
};

const POINTS_DESCRIPTION = 'Saldo de demostración (script seed-demo-customers)';

async function createAdminContext(app: import('@nestjs/common').INestApplicationContext): Promise<RequestContext> {
    const connection = app.get(TransactionalConnection);
    const { superadminCredentials } = config.authOptions;
    const superAdminUser = await connection.rawConnection.getRepository(User).findOneOrFail({
        where: { identifier: superadminCredentials?.identifier },
        relations: { roles: { channels: true } },
    });
    return app.get(RequestContextService).create({ apiType: 'admin', user: superAdminUser });
}

/** Crea el cliente (verificado, con contraseña) o actualiza sus datos si ya existe. Devuelve si se ha creado. */
async function ensureCustomer(
    ctx: RequestContext,
    app: import('@nestjs/common').INestApplicationContext,
    demo: DemoCustomer,
    password: string,
): Promise<{ customer: Customer; created: boolean }> {
    const customerService = app.get(CustomerService);
    const existing = await app
        .get(TransactionalConnection)
        .getRepository(ctx, Customer)
        .findOne({ where: { emailAddress: demo.emailAddress, deletedAt: IsNull() } });

    let customer: Customer;
    let created = false;
    if (existing) {
        customer = await customerService.update(ctx, {
            id: existing.id,
            firstName: demo.firstName,
            lastName: demo.lastName,
            phoneNumber: demo.phoneNumber,
        });
    } else {
        const result = await customerService.create(
            ctx,
            {
                firstName: demo.firstName,
                lastName: demo.lastName,
                emailAddress: demo.emailAddress,
                phoneNumber: demo.phoneNumber,
            },
            password,
        );
        if (isGraphQlErrorResult(result)) {
            throw new Error(`No se pudo crear ${demo.emailAddress}: ${result.message}`);
        }
        customer = result;
        created = true;
    }

    const addresses = await customerService.findAddressesByCustomerId(ctx, customer.id);
    if (!addresses.some(a => a.streetLine1 === demo.address.streetLine1 && a.postalCode === demo.address.postalCode)) {
        await customerService.createAddress(ctx, customer.id, demo.address);
    }
    return { customer, created };
}

/** Deja el saldo de puntos exactamente en `target`, con un ajuste manual visible en el historial. */
async function ensurePoints(ctx: RequestContext, loyaltyService: LoyaltyService, customerId: ID, target: number): Promise<void> {
    const balance = await loyaltyService.getBalance(ctx, customerId);
    if (balance !== target) {
        await loyaltyService.adjustBalance(ctx, customerId, target - balance, POINTS_DESCRIPTION);
    }
}

async function ensureAthlete(ctx: RequestContext, athleteService: AthleteService, customerId: ID): Promise<void> {
    let athlete = await athleteService.findByCustomerId(ctx, customerId);
    if (!athlete) {
        const result = await athleteService.create(ctx, { customerId, enabled: true, notes: ATHLETE_NOTES, code: ATHLETE_CODE });
        if (!result.success) {
            throw new Error(`No se pudo crear el atleta: ${result.reason}`);
        }
        athlete = result.athlete;
    }
    // Activo, con sus notas y sin tope de canje (lo normal en los atletas).
    const updated = await athleteService.update(ctx, athlete.id, { enabled: true, notes: ATHLETE_NOTES, maxRedeemPerOrder: null });
    if (!updated.success) {
        throw new Error(`No se pudo actualizar el atleta: ${updated.reason}`);
    }
    const code = updated.athlete.codes.find(c => c.code === ATHLETE_CODE.code);
    const codeResult = code
        ? await athleteService.updateCode(ctx, code.id, ATHLETE_CODE)
        : await athleteService.createCode(ctx, athlete.id, ATHLETE_CODE);
    if (!codeResult.success) {
        throw new Error(`No se pudo preparar el código ${ATHLETE_CODE.code}: ${codeResult.reason}`);
    }
}

async function main(): Promise<void> {
    if (getAppEnv() === 'production' && !process.argv.includes('--allow-production')) {
        throw new Error('APP_ENV=production: son cuentas de prueba. Si de verdad las quieres aquí, añade --allow-production.');
    }
    const password = process.env.DEMO_PASSWORD?.trim() || randomBytes(9).toString('base64url');

    const worker = await bootstrapWorker(config);
    const app = worker.app;
    try {
        const ctx = await createAdminContext(app);
        const loyaltyService = app.get(LoyaltyService);

        const athlete = await ensureCustomer(ctx, app, ATHLETE, password);
        await ensureAthlete(ctx, app.get(AthleteService), athlete.customer.id);
        await ensurePoints(ctx, loyaltyService, athlete.customer.id, ATHLETE.points);

        const customer = await ensureCustomer(ctx, app, CUSTOMER, password);
        await ensurePoints(ctx, loyaltyService, customer.customer.id, CUSTOMER.points);

        Logger.info('Cuentas de ejemplo listas.', loggerCtx);
        const line = (demo: DemoCustomer, created: boolean, extra: string) =>
            `  ${demo.emailAddress}  ${created ? `contraseña: ${password}` : '(ya existía: contraseña sin cambiar)'}  ${extra}`;
        console.log('\nCuentas de ejemplo:');
        console.log(line(ATHLETE, athlete.created, `ATLETA, código ${ATHLETE_CODE.code}, ${ATHLETE.points} puntos`));
        console.log(line(CUSTOMER, customer.created, `CLIENTE, ${CUSTOMER.points} puntos`));
        console.log('');
    } finally {
        await app.close();
    }
}

main()
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
