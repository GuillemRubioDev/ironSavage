/**
 * Reparto del descuento por puntos entre los tipos de IVA del pedido.
 *
 * El canje es un descuento sobre la venta, así que tiene que reducir la base imponible
 * y la cuota de IVA de lo que descuenta. Por eso se aplica como uno o varios recargos
 * negativos CON IVA incluido (uno por tipo), en proporción a lo que el pedido lleva de
 * cada tipo. Sin esto, con el canal en precios sin IVA, Vendure tomaba el descuento
 * entero como base sin IVA: la base del pedido quedaba negativa (y el envío dejaba de
 * estar disponible) y el IVA de la factura no bajaba.
 *
 * Primero se descuentan los productos; solo lo que sobre (clientes normales con un
 * pedido muy pequeño) se reparte sobre el envío.
 */
export interface DiscountTaxPortion {
    taxRate: number;
    /** Importe del descuento con IVA, en céntimos, positivo. */
    amountWithTax: number;
}

/** Reparte `amount` entre `weights` en proporción, en enteros, sumando exactamente `amount`. */
function allocate(amount: number, weights: number[]): number[] {
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    if (totalWeight <= 0) {
        return weights.map((_, i) => (i === 0 ? amount : 0));
    }
    const shares = weights.map(w => Math.floor((amount * w) / totalWeight));
    let rest = amount - shares.reduce((a, b) => a + b, 0);
    const byWeight = weights.map((_, i) => i).sort((a, b) => weights[b] - weights[a]);
    for (let k = 0; rest > 0; k = (k + 1) % byWeight.length, rest--) {
        shares[byWeight[k]]++;
    }
    return shares;
}

function sumByRate(items: Array<{ taxRate: number; amount: number }>): Map<number, number> {
    const byRate = new Map<number, number>();
    for (const item of items) {
        if (item.amount > 0) byRate.set(item.taxRate, (byRate.get(item.taxRate) ?? 0) + item.amount);
    }
    return byRate;
}

function spread(amount: number, byRate: Map<number, number>): DiscountTaxPortion[] {
    const rates = [...byRate.keys()];
    const shares = allocate(amount, rates.map(r => byRate.get(r)!));
    return rates.map((taxRate, i) => ({ taxRate, amountWithTax: shares[i] }));
}

export function splitDiscountByTaxRate(
    discountCents: number,
    order: {
        lines?: Array<{ taxRate: number; proratedLinePriceWithTax: number }>;
        shippingLines?: Array<{ taxRate: number; discountedPriceWithTax: number }>;
    },
): DiscountTaxPortion[] {
    if (discountCents <= 0) return [];
    const products = sumByRate((order.lines ?? []).map(l => ({ taxRate: l.taxRate, amount: l.proratedLinePriceWithTax })));
    const shipping = sumByRate((order.shippingLines ?? []).map(s => ({ taxRate: s.taxRate, amount: s.discountedPriceWithTax })));
    const productsTotal = [...products.values()].reduce((a, b) => a + b, 0);
    const shippingTotal = [...shipping.values()].reduce((a, b) => a + b, 0);

    if (productsTotal + shippingTotal <= 0) {
        // Sin líneas con importe (no debería pasar: el canje exige un total mayor).
        return [{ taxRate: 0, amountWithTax: discountCents }];
    }

    const onProducts = Math.min(discountCents, productsTotal);
    const portions = onProducts > 0 ? spread(onProducts, products) : [];
    const rest = discountCents - onProducts;
    if (rest > 0) {
        const target = shippingTotal > 0 ? shipping : products;
        for (const portion of spread(rest, target)) {
            const existing = portions.find(p => p.taxRate === portion.taxRate);
            if (existing) existing.amountWithTax += portion.amountWithTax;
            else portions.push(portion);
        }
    }
    return portions.filter(p => p.amountWithTax > 0);
}
