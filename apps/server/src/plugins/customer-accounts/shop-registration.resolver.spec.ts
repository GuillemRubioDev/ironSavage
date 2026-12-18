import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const { NativeAuthenticationMethod } = require('@vendure/core');
const { AlreadyRegisteredEvent } = require('./already-registered.event');
const { ShopRegistrationResolver } = require('./shop-registration.resolver');

const CTX = {} as any;
const INPUT = { emailAddress: 'cliente@example.com', firstName: 'Ana', password: 'x'.repeat(12) };

function createResolver(user: any, registerResult: any = { success: true }) {
    const published: any[] = [];
    const registered: any[] = [];
    const resolver = new ShopRegistrationResolver(
        {
            registerCustomerAccount: async (_ctx: any, input: any) => {
                registered.push(input);
                return registerResult;
            },
        },
        { getUserByEmailAddress: async () => user },
        { publish: async (event: any) => void published.push(event) },
    );
    return { resolver, published, registered };
}

const nativeUser = (verified: boolean) => ({ id: 1, verified, authenticationMethods: [new NativeAuthenticationMethod()] });

test('un correo con cuenta verificada responde igual que uno nuevo, pero avisa a su dueño', async () => {
    const { resolver, published } = createResolver(nativeUser(true));
    assert.deepEqual(await resolver.registerCustomerAccount(CTX, { input: INPUT }), { success: true });
    assert.equal(published.length, 1);
    assert.ok(published[0] instanceof AlreadyRegisteredEvent);
    assert.equal(published[0].user.id, 1);
});

test('un correo nuevo o sin verificar sigue el registro normal, sin ese aviso', async () => {
    for (const user of [undefined, nativeUser(false)]) {
        const { resolver, published, registered } = createResolver(user);
        assert.deepEqual(await resolver.registerCustomerAccount(CTX, { input: INPUT }), { success: true });
        assert.deepEqual(registered, [INPUT]);
        assert.equal(published.length, 0);
    }
});

test('un conflicto de correo no se revela; los demás errores sí llegan', async () => {
    const conflict = { __typename: 'EmailAddressConflictError', errorCode: 'EMAIL_ADDRESS_CONFLICT_ERROR', message: '' };
    assert.deepEqual(await createResolver(undefined, conflict).resolver.registerCustomerAccount(CTX, { input: INPUT }), { success: true });
    const weak = { __typename: 'PasswordValidationError', errorCode: 'PASSWORD_VALIDATION_ERROR', message: '' };
    assert.equal(await createResolver(undefined, weak).resolver.registerCustomerAccount(CTX, { input: INPUT }), weak);
});
