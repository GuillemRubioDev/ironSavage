'use server';

import {updateTag} from 'next/cache';

/**
 * Vacía la caché del carrito tras un pago por redirección (Redsys).
 * El pedido pasa a pagado en el servidor (notificación de Redsys o la confirmación
 * de order-confirmation) sin pasar por ninguna acción del carrito, así que el botón
 * de la cabecera seguía mostrando el importe anterior hasta que el cliente tocaba algo.
 */
export async function refreshCartAfterPayment(): Promise<void> {
    updateTag('cart');
    updateTag('active-order');
}
