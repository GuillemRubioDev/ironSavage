const DEFAULT_DESTINATION = '/mi-cuenta';

// Páginas de acceso, con o sin prefijo de idioma: volver a ellas con la sesión iniciada
// redirigiría otra vez, en bucle.
const AUTH_PAGE = /^\/(?:[a-z]{2}\/)?(?:login|registro)(?:[/?#]|$)/;

/** A dónde llevar a quien abre /login o /registro con la sesión ya iniciada. */
export function signedInDestination(redirectTo: string | string[] | undefined): string {
    if (typeof redirectTo !== 'string') return DEFAULT_DESTINATION;
    // Solo rutas internas: «//otro.sitio» y «/\otro.sitio» salen de la tienda.
    if (!/^\/(?![/\\])/.test(redirectTo)) return DEFAULT_DESTINATION;
    return AUTH_PAGE.test(redirectTo) ? DEFAULT_DESTINATION : redirectTo;
}
