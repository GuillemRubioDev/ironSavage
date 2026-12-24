import { DataTableDisplayComponent, DateTime } from '@vendure/dashboard';

import { ORDER_STATE_COLORS } from '../order-state-colors';

/**
 * El dashboard no deja dar una clase a cada fila de una tabla, pero sí cambiar cómo
 * se pinta una celda (solo en columnas que la lista de pedidos no personaliza ya: la
 * de «Estado» tiene su propia celda y el dashboard ignora ahí los displayComponents).
 * Por eso la marca va en la celda de «Actualizado en», que se pinta igual que siempre
 * (DateTime) y lleva el estado del pedido en `data-order-state`; una regla CSS con
 * `:has()` colorea toda la fila que la contiene. Si alguien oculta esa columna, las
 * filas se quedan sin color. La regla se añade una sola vez al cargar el módulo.
 */
const STYLE_ID = 'order-state-row-colors';
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = Object.entries(ORDER_STATE_COLORS)
        .map(([state, color]) => `tr:has([data-order-state="${state}"]) > td { background-color: ${color}; }`)
        .join('\n');
    document.head.appendChild(style);
}

export const OrderStateRowColorCell: DataTableDisplayComponent = props => {
    const state = (props.row.original as { state?: string }).state ?? '';
    return (
        <span data-order-state={state}>
            {props.value ? <DateTime value={props.value} /> : null}
        </span>
    );
};
