// Fase 4A del rediseño: carrito, canje de puntos y panel lateral.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const src = path.join(import.meta.dirname, '..', '..', 'src');
const read = f => readFile(path.join(src, f), 'utf8').catch(() => '');
const json = async f => JSON.parse(await read(f));
const load = async f => import(new URL(`../../src/${f}`, import.meta.url)).catch(() => ({}));

test('resumen oscuro con recargos (canje de puntos) y barra fija en móvil', async () => {
    assert.match(await read('features/cart/graphql.ts'), /surcharges \{\s*id\s*sku\s*description\s*priceWithTax\s*\}/);
    const summary = await read('features/cart/routes/order-summary.tsx');
    assert.match(summary, /bg-brand/);
    assert.match(summary, /activeOrder\.surcharges/);
    assert.match(summary, /lg:hidden fixed inset-x-0 bottom-0/);
});

test('carrito vacío sin título duplicado y con enlace a seguir comprando', async () => {
    const items = await read('features/cart/routes/cart-items.tsx');
    assert.doesNotMatch(items, /<h1/);
    assert.match(items, /href="\/productos"/);
});

test('el máximo canjeable respeta saldo, tope por pedido y total del pedido', async () => {
    const {maxRedeemablePoints} = await load('features/loyalty/redemption.ts');
    const base = {pointValueInCents: 1, maxDiscountPerOrderCents: 2000};
    assert.equal(maxRedeemablePoints({...base, balance: 500, orderTotalWithTax: 8139}), 500);
    assert.equal(maxRedeemablePoints({...base, balance: 5000, orderTotalWithTax: 8139}), 2000);
    assert.equal(maxRedeemablePoints({...base, balance: 5000, orderTotalWithTax: 1500}), 1499);
    assert.equal(maxRedeemablePoints({...base, balance: 0, orderTotalWithTax: 1500}), 0);
});

test('atletas: sin tope fijo, pueden pagar todos los productos con puntos pero nunca el envío', async () => {
    const {maxRedeemablePoints} = await load('features/loyalty/redemption.ts');
    const athlete = {pointValueInCents: 1, maxDiscountPerOrderCents: null, productsOnly: true};
    // 81,39 € de productos + 5 € de envío.
    assert.equal(maxRedeemablePoints({...athlete, balance: 20000, orderSubTotalWithTax: 8139, orderTotalWithTax: 8639}), 8139);
    assert.equal(maxRedeemablePoints({...athlete, balance: 3000, orderSubTotalWithTax: 8139, orderTotalWithTax: 8639}), 3000);
    // Con envío gratis siempre queda al menos 1 céntimo por pagar.
    assert.equal(maxRedeemablePoints({...athlete, balance: 20000, orderSubTotalWithTax: 8139, orderTotalWithTax: 8139}), 8138);
    // Con tope propio puesto desde el panel.
    assert.equal(maxRedeemablePoints({...athlete, maxDiscountPerOrderCents: 5000, balance: 20000, orderSubTotalWithTax: 8139, orderTotalWithTax: 8639}), 5000);
});

test('el canje usa las mutaciones del servidor, refresca el carrito y solo aparece con sesión', async () => {
    assert.match(await read('features/loyalty/graphql.ts'), /redeemLoyaltyPoints\(points: \$points\)/);
    assert.match(await read('features/loyalty/graphql.ts'), /cancelLoyaltyPointsRedemption/);
    const actions = await read('features/loyalty/redeem-actions.ts');
    assert.match(actions, /^'use server';/);
    assert.match(actions, /updateTag\('cart'\)/);
    assert.match(actions, /t\(`redeem\.errors\.\$\{code\}`\)/);
    const cart = await read('features/cart/routes/cart.tsx');
    assert.match(cart, /loyaltyAccount/);
    assert.match(cart, /redemptionSlot=\{/);
    assert.match(cart, /redemptionState\(/);
    const ui = await read('features/loyalty/points-redemption.tsx');
    assert.match(ui, /maxPoints < minPoints/);
    for (const loc of ['es', 'en']) {
        const r = (await json(`features/loyalty/messages/${loc}.json`)).Loyalty.redeem;
        for (const k of ['title', 'available', 'equals', 'apply', 'applied', 'remove', 'minimum']) assert.ok(r[k], `${loc}: falta redeem.${k}`);
        for (const c of ['BELOW_MINIMUM', 'ALREADY_REDEEMED', 'EXCEEDS_MAX_DISCOUNT', 'EXCEEDS_ORDER_TOTAL', 'INSUFFICIENT_BALANCE', 'NO_CUSTOMER', 'generic']) assert.ok(r.errors[c], `${loc}: falta redeem.errors.${c}`);
    }
});

test('panel lateral: se abre tras añadir desde la tarjeta y la ficha, con pedido activo y "Combínalo con"', async () => {
    const drawer = await read('features/cart/cart-drawer.tsx');
    assert.match(drawer, /^'use client';/);
    assert.match(drawer, /export function useCartDrawer\b/);
    assert.match(drawer, /export function CartDrawerProvider\b/);
    assert.match(drawer, /side="right"/);
    assert.match(drawer, /href="\/carrito"/);
    assert.match(drawer, /href="\/checkout"/);
    const data = await read('features/cart/drawer-data.ts');
    assert.match(data, /^'use server';/);
    assert.match(data, /filterVisibleProducts/);
    assert.match(await read('site/locale-layout.tsx'), /<CartDrawerProvider>/);
    assert.match(await read('features/products/components/quick-add-button.tsx'), /openCartDrawer\(loaded\.slug\)/);
    assert.match(await read('features/products/components/product-info.tsx'), /openCartDrawer\(product\.slug\)/);
    for (const loc of ['es', 'en']) {
        const c = (await json(`features/cart/messages/${loc}.json`)).Cart;
        for (const k of ['drawerTitle', 'combineWith', 'viewCart', 'drawerError']) assert.ok(c[k], `${loc}: falta Cart.${k}`);
    }
});

// Arreglos de la revisión final de la fase 4A.
test('el motivo del rechazo del canje sale del texto del servidor (su errorCode es siempre el mismo)', async () => {
    const {redemptionErrorReason} = await load('features/loyalty/redemption.ts');
    assert.equal(redemptionErrorReason('This order already has an active points redemption'), 'ALREADY_REDEEMED');
    assert.equal(redemptionErrorReason('Not enough points in the account balance'), 'INSUFFICIENT_BALANCE');
    assert.equal(redemptionErrorReason('This would exceed the order total'), 'EXCEEDS_ORDER_TOTAL');
    assert.equal(redemptionErrorReason('algo raro'), 'generic');
    const actions = await read('features/loyalty/redeem-actions.ts');
    assert.match(actions, /redemptionErrorReason\(result\.message\)/);
    // También se refresca el carrito al fallar (otra pestaña pudo cambiarlo).
    assert.equal((actions.match(/updateTag\('cart'\)/g) ?? []).length >= 3, true);
});

test('el campo de puntos se escribe libremente y se valida al enviar', async () => {
    const ui = await read('features/loyalty/points-redemption.tsx');
    assert.match(ui, /useState\(String\(maxPoints\)\)/);
    assert.match(ui, /const valid = Number\.isInteger\(parsed\) && parsed >= minPoints && parsed <= maxPoints/);
    assert.match(ui, /disabled=\{pending \|\| !valid\}/);
});

test('el canje se explica igual en el carrito y en el checkout, con texto traducido', async () => {
    const checkoutGql = await read('features/checkout/graphql.ts');
    assert.match(checkoutGql, /surcharges \{\s*id\s*sku\s*description\s*priceWithTax\s*\}/);
    const checkoutSummary = await read('features/checkout/routes/order-summary.tsx');
    assert.match(checkoutSummary, /order\.surcharges/);
    assert.match(checkoutSummary, /t\('loyaltyDiscount'\)/);
    assert.match(await read('features/cart/routes/order-summary.tsx'), /t\('loyaltyDiscount'\)/);
    for (const loc of ['es', 'en']) {
        assert.ok((await json(`features/cart/messages/${loc}.json`)).Cart.loyaltyDiscount);
        assert.ok((await json(`features/checkout/messages/${loc}.json`)).Checkout.loyaltyDiscount);
    }
});

// Canje también en el pago: quien va directo desde el panel lateral no pasa por /carrito.
test('el estado del canje se calcula con el pedido (máximo, canje aplicado y pedido pequeño)', async () => {
    const {redemptionState} = await load('features/loyalty/redemption.ts');
    const athlete = {balance: 15000, minPoints: 100, pointValueInCents: 1, maxDiscountPerOrderCents: null, productsOnly: true};
    // Atleta: todos los productos, nunca el envío.
    assert.deepEqual(redemptionState(athlete, {totalWithTax: 8639, subTotalWithTax: 8139, surcharges: []}),
        {applied: null, maxPoints: 8139, orderTooSmall: false});
    // Cliente normal: tope general de 20 €.
    const customer = {...athlete, balance: 2500, maxDiscountPerOrderCents: 2000, productsOnly: false};
    assert.equal(redemptionState(customer, {totalWithTax: 8639, subTotalWithTax: 8139}).maxPoints, 2000);
    // Canje ya aplicado: se lee del recargo negativo del servidor.
    const withSurcharge = {totalWithTax: 6639, subTotalWithTax: 8139, surcharges: [{sku: 'LOYALTY_POINTS_DISCOUNT', priceWithTax: -2000}]};
    assert.deepEqual(redemptionState(customer, withSurcharge).applied, {points: 2000, amount: -2000});
    // Saldo suficiente pero pedido de menos de 1 €.
    assert.equal(redemptionState(customer, {totalWithTax: 50, subTotalWithTax: 50}).orderTooSmall, true);
});

test('el resumen del pago incluye el canje de puntos y relee el pedido al cambiarlo', async () => {
    const page = await read('features/checkout/routes/page.tsx');
    assert.match(page, /getRedemptionData\(\)/);
    assert.match(page, /redemption=\{redemption\}/);
    assert.match(await read('features/checkout/routes/checkout-provider.tsx'), /redemption: RedemptionData \| null/);
    const summary = await read('features/checkout/routes/order-summary.tsx');
    assert.match(summary, /<PointsRedemption/);
    assert.match(summary, /redemptionState\(redemption, order\)/);
    assert.match(summary, /onChanged=\{\(\) => router\.refresh\(\)\}/);
    // El resumen se pinta dos veces (móvil y escritorio): el campo no puede tener un id fijo.
    const ui = await read('features/loyalty/points-redemption.tsx');
    assert.match(ui, /useId\(\)/);
    assert.doesNotMatch(ui, /id="redeem-points"/);
});

// El canje llega como un recargo negativo con IVA por cada tipo de IVA del pedido, y
// Vendure lo resta dentro de subTotalWithTax.
test('varios recargos de canje se muestran como una sola fila y el subtotal es el de los productos', async () => {
    const {groupSurcharges, productsSubTotalWithTax, redemptionState} = await load('features/loyalty/redemption.ts');
    const surcharges = [
        {id: '1', sku: 'LOYALTY_POINTS_DISCOUNT', description: 'pts', priceWithTax: -1200},
        {id: '2', sku: 'LOYALTY_POINTS_DISCOUNT', description: 'pts', priceWithTax: -800},
        {id: '3', sku: 'OTRO', description: 'Otro', priceWithTax: 300},
    ];
    assert.deepEqual(groupSurcharges(surcharges).map(s => [s.id, s.priceWithTax]), [['1', -2000], ['3', 300]]);
    assert.deepEqual(groupSurcharges(null), []);
    assert.equal(productsSubTotalWithTax({subTotalWithTax: 0, surcharges: [{priceWithTax: -8139}]}), 8139);
    const data = {balance: 5000, minPoints: 100, pointValueInCents: 1, maxDiscountPerOrderCents: 2000, productsOnly: false};
    assert.deepEqual(redemptionState(data, {totalWithTax: 8000, subTotalWithTax: 8000, surcharges}).applied, {points: 2000, amount: -2000});
    for (const f of ['features/cart/routes/order-summary.tsx', 'features/checkout/routes/order-summary.tsx', 'features/account/routes/orders/[code]/order-detail.tsx']) {
        const src = await read(f);
        assert.match(src, /productsSubTotalWithTax\(/, f);
        assert.match(src, /groupSurcharges\(/, f);
    }
});
