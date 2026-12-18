import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const { assertInvoiceIdentity } = require('./production-safety');

const REAL = {
    INVOICE_STORE_NAME: 'EMPRESA, S.L.',
    INVOICE_STORE_TAX_ID: 'B12345678',
    INVOICE_STORE_ADDRESS: 'Calle Mayor, 1',
    INVOICE_STORE_EMAIL: 'facturacion@empresa.test',
    INVOICE_STORE_REGISTRY: 'Registro Mercantil de Barcelona, hoja B-1',
};

test('con los datos fiscales completos se puede arrancar', () => {
    assert.doesNotThrow(() => assertInvoiceIdentity(REAL));
});

test('sin un dato fiscal, o con el de ejemplo, producción no arranca', () => {
    assert.throws(() => assertInvoiceIdentity({ ...REAL, INVOICE_STORE_TAX_ID: '' }), /INVOICE_STORE_TAX_ID/);
    assert.throws(() => assertInvoiceIdentity({ ...REAL, INVOICE_STORE_TAX_ID: 'B00000000' }), /INVOICE_STORE_TAX_ID/);
    assert.throws(() => assertInvoiceIdentity({ ...REAL, INVOICE_STORE_REGISTRY: undefined }), /INVOICE_STORE_REGISTRY/);
});
