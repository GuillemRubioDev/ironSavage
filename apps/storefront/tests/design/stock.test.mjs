// El selector de cantidad no deja pedir más unidades de las que quedan.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const src = path.join(import.meta.dirname, '..', '..', 'src');
const read = f => readFile(path.join(src, f), 'utf8');
const {maxOrderable, fewUnitsLeft} = await import(new URL('../../src/features/products/stock.ts', import.meta.url));

test('maxOrderable: agotado → 0; con stock → lo que queda; valores antiguos → 99', () => {
    assert.equal(maxOrderable('OUT_OF_STOCK'), 0);
    assert.equal(maxOrderable(undefined), 0);
    assert.equal(maxOrderable('5'), 5);
    assert.equal(maxOrderable('99'), 99);
    assert.equal(maxOrderable('IN_STOCK'), 99);
    assert.equal(maxOrderable('LOW_STOCK'), 99);
});

test('fewUnitsLeft: solo avisa con 5 o menos', () => {
    assert.equal(fewUnitsLeft('3'), 3);
    assert.equal(fewUnitsLeft('5'), 5);
    assert.equal(fewUnitsLeft('6'), null);
    assert.equal(fewUnitsLeft('OUT_OF_STOCK'), null);
});

test('la ficha y el carrito usan el límite', async () => {
    const info = await read('features/products/components/product-info.tsx');
    assert.match(info, /maxOrderable\(selectedVariant\.stockLevel\)/);
    assert.match(info, /quantity >= maxQuantity/);
    const control = await read('features/cart/routes/quantity-control.tsx');
    assert.match(control, /quantity >= maxQuantity/);
    const items = await read('features/cart/routes/cart-items.tsx');
    assert.match(items, /maxQuantity=\{maxOrderable\(line\.productVariant\.stockLevel\)\}/);
});
