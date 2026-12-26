'use client';

import {useEffect, useRef} from 'react';
import {useRouter} from 'next/navigation';
import {refreshCartAfterPayment} from './refresh-cart-action';

/**
 * Se pinta en la confirmación del pedido cuando el pago ya está confirmado: invalida
 * la caché del carrito una vez y refresca la página, para que el botón de la cabecera
 * pase a 0 € sin que el cliente tenga que tocar nada. No pinta nada.
 */
export function CartRefreshAfterPayment() {
    const router = useRouter();
    const done = useRef(false);

    useEffect(() => {
        if (done.current) return;
        done.current = true;
        refreshCartAfterPayment()
            .then(() => router.refresh())
            .catch(() => {
                // Sin conexión o error puntual: el carrito se corregirá en la próxima interacción.
            });
    }, [router]);

    return null;
}
