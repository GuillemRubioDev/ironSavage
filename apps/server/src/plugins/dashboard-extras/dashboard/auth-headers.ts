/**
 * Cabeceras con las que el dashboard se identifica ante el servidor: la sesión
 * guardada en el navegador (Bearer) y el canal seleccionado. Va en un archivo sin
 * importaciones para poder probarla con los tests del servidor.
 */
export function buildAuthHeaders(sessionToken: string | null, channelToken: string | null): Record<string, string> {
    const headers: Record<string, string> = {};
    if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
    }
    if (channelToken) {
        headers['vendure-token'] = channelToken;
    }
    return headers;
}
