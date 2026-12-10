import type {MetadataRoute} from 'next';
import {SITE_NAME} from '@/config/metadata';

/**
 * Manifiesto de la aplicación web: lo que usa el móvil o el ordenador al «instalar»
 * la tienda (icono, nombre y colores de la ventana).
 *
 * - `theme_color` es el rojo de la franja superior (--primary-solid en globals.css):
 *   la barra de estado del móvil y la de título de la app instalada se funden con
 *   ella en vez de quedar en blanco. Debe ir a la par con `themeColor` del viewport
 *   (site/locale-layout.tsx).
 * - `background_color` es el negro de la cabecera: el fondo de la pantalla de
 *   arranque mientras carga.
 * - Los iconos están copiados en public/app/ porque los de app/[locale]/ cuelgan del
 *   prefijo de idioma y el manifiesto necesita una URL fija.
 */
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: SITE_NAME,
        short_name: SITE_NAME,
        description: 'Suplementación deportiva',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#e7000b',
        background_color: '#0b0b0c',
        lang: 'es',
        icons: [
            {src: '/app/icon-180.png', sizes: '180x180', type: 'image/png'},
            {src: '/app/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
        ],
    };
}
