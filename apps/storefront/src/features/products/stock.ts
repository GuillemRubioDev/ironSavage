/** Lo máximo que deja elegir el selector de cantidad. */
export const MAX_QUANTITY = 99;
/** Por debajo de esto la ficha avisa de que quedan pocas unidades. */
export const LOW_STOCK_WARNING = 5;

/**
 * Cuántas unidades se pueden pedir de una variante según su `stockLevel`. El servidor
 * (ExactStockDisplayStrategy) devuelve «OUT_OF_STOCK» o el número de unidades vendibles
 * como texto, con tope de 99. Si llegara un valor antiguo («IN_STOCK», «LOW_STOCK»), no se
 * limita: el servidor rechaza de todas formas lo que no se pueda vender.
 */
export function maxOrderable(stockLevel: string | null | undefined): number {
    if (!stockLevel || stockLevel === 'OUT_OF_STOCK') return 0;
    const units = Number(stockLevel);
    if (Number.isInteger(units)) return Math.max(0, Math.min(units, MAX_QUANTITY));
    return MAX_QUANTITY;
}

/** Unidades que quedan, si son pocas (para «Solo quedan 3»); si no, null. */
export function fewUnitsLeft(stockLevel: string | null | undefined): number | null {
    const units = Number(stockLevel);
    return Number.isInteger(units) && units > 0 && units <= LOW_STOCK_WARNING ? units : null;
}
