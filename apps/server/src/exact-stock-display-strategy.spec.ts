import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatStockLevel } from './exact-stock-display-strategy';

describe('formatStockLevel', () => {
    it('sin stock vendible → OUT_OF_STOCK', () => {
        assert.equal(formatStockLevel(0), 'OUT_OF_STOCK');
        assert.equal(formatStockLevel(-3), 'OUT_OF_STOCK');
    });
    it('con stock → el número de unidades', () => {
        assert.equal(formatStockLevel(5), '5');
        assert.equal(formatStockLevel(1), '1');
    });
    it('nunca enseña más de 99 (ni con inventario sin controlar)', () => {
        assert.equal(formatStockLevel(250), '99');
        assert.equal(formatStockLevel(Number.MAX_SAFE_INTEGER), '99');
        assert.equal(formatStockLevel(Infinity), '99');
    });
});
