import {getActiveCustomer} from '@/features/account/customer';
import {redirect} from '@/platform/i18n/navigation';
import {getRouteLocale} from '@/platform/i18n/server';
import {signedInDestination} from '../signed-in-destination';

interface RedirectSignedInProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Con la sesión iniciada no tiene sentido entrar otra vez ni crear otra cuenta: lleva al
 * destino pendiente (redirectTo, p. ej. el pago) o, si no hay, a "Mi cuenta".
 * Pregunta a Vendure en vez de mirar la cookie, que también la llevan los carritos
 * anónimos. No pinta nada y lee cookies y la URL: va en su propio <Suspense> para no
 * retrasar el formulario a quien no tiene sesión.
 */
export async function RedirectSignedIn({searchParams}: RedirectSignedInProps) {
    if (await getActiveCustomer()) {
        const {redirectTo} = await searchParams;
        redirect({href: signedInDestination(redirectTo), locale: await getRouteLocale()});
    }
    return null;
}
