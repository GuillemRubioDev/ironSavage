import {getActiveCustomer} from '@/features/account/customer';
import {redirect} from '@/platform/i18n/navigation';
import {getRouteLocale} from '@/platform/i18n/server';

/**
 * Con la sesión iniciada no tiene sentido crear otra cuenta: lleva a "Mi cuenta".
 * Pregunta a Vendure en vez de mirar la cookie, que también la llevan los carritos
 * anónimos. No pinta nada y lee cookies: va en su propio <Suspense> para no retrasar
 * el formulario a quien no tiene sesión.
 */
export async function RedirectSignedIn() {
    if (await getActiveCustomer()) {
        redirect({href: '/mi-cuenta', locale: await getRouteLocale()});
    }
    return null;
}
