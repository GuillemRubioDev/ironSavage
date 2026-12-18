import assert from 'node:assert/strict';
import test from 'node:test';
import { splitDiscountByTaxRate } from './discount-tax-split';

const line = (taxRate: number, proratedLinePriceWithTax: number) => ({ taxRate, proratedLinePriceWithTax });
const shipping = (taxRate: number, discountedPriceWithTax: number) => ({ taxRate, discountedPriceWithTax });

test('un solo tipo de IVA: todo el descuento a ese tipo', () => {
    assert.deepEqual(splitDiscountByTaxRate(8139, { lines: [line(10, 8139)], shippingLines: [shipping(21, 500)] }), [
        { taxRate: 10, amountWithTax: 8139 },
    ]);
});

test('varios tipos: en proporción a lo que el pedido lleva de cada uno, sumando exacto', () => {
    const portions = splitDiscountByTaxRate(2000, { lines: [line(10, 6000), line(21, 4000), line(10, 0)] });
    assert.deepEqual(portions, [
        { taxRate: 10, amountWithTax: 1200 },
        { taxRate: 21, amountWithTax: 800 },
    ]);
    const odd = splitDiscountByTaxRate(1001, { lines: [line(10, 3333), line(21, 3333), line(4, 3334)] });
    assert.equal(odd.reduce((s, p) => s + p.amountWithTax, 0), 1001);
});

test('lo que supera los productos se descuenta del envío, a su tipo', () => {
    assert.deepEqual(splitDiscountByTaxRate(2000, { lines: [line(10, 1500)], shippingLines: [shipping(21, 500)] }), [
        { taxRate: 10, amountWithTax: 1500 },
        { taxRate: 21, amountWithTax: 500 },
    ]);
});

test('sin líneas con importe se devuelve una sola parte sin IVA', () => {
    assert.deepEqual(splitDiscountByTaxRate(100, {}), [{ taxRate: 0, amountWithTax: 100 }]);
    assert.deepEqual(splitDiscountByTaxRate(0, { lines: [line(10, 100)] }), []);
});
