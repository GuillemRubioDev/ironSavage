import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const { LoyaltyOrderInterceptor } = require('./loyalty-order-interceptor');
const { LOYALTY_SURCHARGE_SKU } = require('./loyalty.service');

function setup(cancelResult: { success: boolean }) {
    const calls: unknown[] = [];
    const loyaltyService = {
        cancelRedemption: async (_ctx: unknown, order: unknown) => {
            calls.push(order);
            return cancelResult;
        },
    };
    const interceptor = new LoyaltyOrderInterceptor();
    interceptor.init({ get: () => loyaltyService });
    return { interceptor, calls };
}

function orderWith(skus: string[]) {
    return { code: 'TEST', surcharges: skus.map((sku, i) => ({ id: i + 1, sku })) };
}

test('al quitar un producto con un canje activo, lo anula y quita sus recargos del pedido', async () => {
    const { interceptor, calls } = setup({ success: true });
    const order = orderWith([LOYALTY_SURCHARGE_SKU, LOYALTY_SURCHARGE_SKU, 'OTRO']);
    await interceptor.willRemoveItemFromOrder({}, order, {});
    assert.equal(calls.length, 1);
    assert.deepEqual(order.surcharges.map(s => s.sku), ['OTRO']);
});

test('también anula el canje al añadir un producto o cambiar una cantidad', async () => {
    const { interceptor, calls } = setup({ success: true });
    await interceptor.willAddItemToOrder({}, orderWith([LOYALTY_SURCHARGE_SKU]), {});
    await interceptor.willAdjustOrderLine({}, orderWith([LOYALTY_SURCHARGE_SKU]), {});
    assert.equal(calls.length, 2);
});

test('sin canje en el pedido no hace nada', async () => {
    const { interceptor, calls } = setup({ success: true });
    const order = orderWith(['OTRO']);
    await interceptor.willRemoveItemFromOrder({}, order, {});
    assert.equal(calls.length, 0);
    assert.equal(order.surcharges.length, 1);
});

test('si no se pudo anular, deja los recargos como estaban', async () => {
    const { interceptor } = setup({ success: false });
    const order = orderWith([LOYALTY_SURCHARGE_SKU]);
    await interceptor.willAdjustOrderLine({}, order, {});
    assert.equal(order.surcharges.length, 1);
});
