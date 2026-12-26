import { ProductVariant, RequestContext, StockDisplayStrategy } from '@vendure/core';

/** Lo máximo que se enseña: el selector de cantidad de la tienda tampoco pasa de 99. */
export const MAX_VISIBLE_STOCK = 99;

/**
 * Lo que devuelve `stockLevel` en la Shop API. La estrategia por defecto de Vendure solo
 * dice «IN_STOCK», «LOW_STOCK» u «OUT_OF_STOCK», así que la tienda dejaba elegir 20
 * unidades aunque quedaran 5. Con esta, devuelve:
 *
 * - `"OUT_OF_STOCK"` si no queda nada que vender (el storefront ya compara con este texto);
 * - si queda, el número de unidades que se pueden vender todavía, como texto y con un
 *   tope de 99 (p. ej. `"5"`). Es el stock vendible: el del almacén menos lo ya vendido
 *   pendiente de enviar y menos el umbral de agotamiento.
 *
 * El servidor sigue siendo quien manda: aunque alguien manipule la petición, Vendure no
 * deja añadir al carrito más de lo vendible (devuelve un error de stock insuficiente).
 */
export class ExactStockDisplayStrategy implements StockDisplayStrategy {
    getStockLevel(_ctx: RequestContext, _variant: ProductVariant, saleableStockLevel: number): string {
        return formatStockLevel(saleableStockLevel);
    }
}

export function formatStockLevel(saleableStockLevel: number): string {
    if (!Number.isFinite(saleableStockLevel) && saleableStockLevel > 0) {
        return String(MAX_VISIBLE_STOCK);
    }
    if (saleableStockLevel < 1) {
        return 'OUT_OF_STOCK';
    }
    return String(Math.min(Math.floor(saleableStockLevel), MAX_VISIBLE_STOCK));
}
