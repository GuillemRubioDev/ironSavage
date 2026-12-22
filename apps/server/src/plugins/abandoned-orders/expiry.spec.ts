import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const { expiryCutoff, orderExpiresAt } = require('./expiry');

const updatedAt = new Date('2026-12-01T10:00:00Z');

test('un pedido sin terminar caduca 30 días después de su último cambio', () => {
    for (const state of ['AddingItems', 'ArrangingPayment']) {
        assert.deepEqual(orderExpiresAt({ state, updatedAt }), new Date('2026-12-31T10:00:00Z'));
    }
});

test('un pedido pagado, cancelado o ya realizado no caduca', () => {
    assert.equal(orderExpiresAt({ state: 'PaymentSettled', updatedAt, orderPlacedAt: updatedAt }), null);
    assert.equal(orderExpiresAt({ state: 'Cancelled', updatedAt }), null);
    assert.equal(orderExpiresAt({ state: 'ArrangingPayment', updatedAt, orderPlacedAt: updatedAt }), null);
});

test('la fecha que ve el cliente coincide con el corte de la limpieza', () => {
    assert.deepEqual(expiryCutoff(orderExpiresAt({ state: 'AddingItems', updatedAt })), updatedAt);
});
