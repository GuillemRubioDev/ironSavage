/**
 * Tienda física que se muestra en el mapa de /contacto.
 *
 * Es el local de la dirección de devoluciones (config/company.ts), confirmado como
 * tienda el 2026-12-10. Con `STORE_LOCATION = null` la página de contacto deja de
 * mostrar el mapa. Nunca pongas aquí el domicilio social: es un domicilio particular.
 */
export const STORE_LOCATION: {name: string; address: string} | null = {
    name: 'Iron Savage',
    address: 'Carrer Vistalegre, 5, local 2, 08921 Santa Coloma de Gramenet (Barcelona)',
};

/** Búsqueda de la dirección en Google Maps (enlace normal: no carga nada en la tienda). */
export function mapsSearchUrl(address: string): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** Mapa incrustable de Google Maps; solo se carga cuando el cliente lo pide (ver StoreMap). */
export function mapsEmbedUrl(address: string): string {
    return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
}
