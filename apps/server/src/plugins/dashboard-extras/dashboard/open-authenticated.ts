import { LS_KEY_SELECTED_CHANNEL_TOKEN, LS_KEY_SESSION_TOKEN } from '@vendure/dashboard';

import { buildAuthHeaders } from './auth-headers';

/**
 * Abre en una pestaña nueva una página de nuestros controladores REST (hoja de
 * pedidos pendientes, etiquetas de envío, PDF de factura) identificándose con la
 * sesión del dashboard.
 *
 * Por qué no basta con `window.open(url)` o un enlace: esa pestaña nueva solo puede
 * identificarse con la cookie de sesión, y el dashboard de Vendure inicia sesión sin
 * «recordarme», así que la cookie se borra al cerrar el navegador mientras que la
 * sesión que guarda el dashboard (localStorage, 30 días) sigue viva. Al volver a
 * abrir el navegador el panel funcionaba pero estas páginas daban 403. Aquí se pide
 * la página con las mismas cabeceras que usa el dashboard y se enseña en la pestaña.
 *
 * La pestaña se abre ANTES de la petición, dentro del clic, para que el navegador no
 * la bloquee como ventana emergente.
 */
export async function openAuthenticated(url: string): Promise<void> {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.title = 'Cargando…';
    win.document.body.textContent = 'Cargando…';

    try {
        const res = await fetch(url, {
            // Solo la sesión del dashboard: si viajara también la cookie, el servidor la
            // miraría primero y una cookie antigua taparía la sesión buena.
            credentials: 'omit',
            headers: buildAuthHeaders(
                localStorage.getItem(LS_KEY_SESSION_TOKEN),
                localStorage.getItem(LS_KEY_SELECTED_CHANNEL_TOKEN),
            ),
        });
        if (!res.ok) {
            win.document.body.textContent =
                res.status === 403
                    ? 'No tienes permiso para ver esta página, o tu sesión ha caducado: vuelve a iniciar sesión en el panel.'
                    : `No se ha podido abrir la página (error ${res.status}).`;
            return;
        }
        const type = res.headers.get('content-type') ?? '';
        if (type.includes('text/html')) {
            const html = await res.text();
            win.document.open();
            win.document.write(html);
            win.document.close();
        } else {
            // PDF u otro archivo: se enseña desde una URL temporal del propio navegador.
            const blobUrl = URL.createObjectURL(await res.blob());
            win.location.href = blobUrl;
            setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        }
    } catch {
        win.document.body.textContent = 'No se ha podido conectar con el servidor. Inténtalo de nuevo.';
    }
}
