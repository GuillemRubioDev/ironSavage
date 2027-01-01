import { randomBytes } from 'crypto';
import { RequestContext } from '@vendure/core';
import { HashedAssetNamingStrategy } from '@vendure/asset-server-plugin';
import { hasWebpPreview } from './webp-asset-preview-strategy';

/**
 * HashedAssetNamingStrategy construye los nombres de archivo con `path.join()`, que
 * en Windows genera barras invertidas. Ese texto se guarda tal cual como `source`/
 * `preview` del recurso y se reutiliza como ruta de la URL, así que lo subido desde
 * Windows da URLs como `/assets/preview\ab\file.jpg`, que no son válidas: los
 * navegadores solo usan `/` como separador (las peticiones fetch/proxy no normalizan
 * las barras invertidas como sí lo hace una navegación normal). Se fuerzan barras
 * normales sea cual sea el sistema operativo.
 */
export class PosixAssetNamingStrategy extends HashedAssetNamingStrategy {
    /**
     * Cada archivo subido lleva una marca aleatoria (`iso-savage-chocolate-a3f91c.png`),
     * aunque se llame igual que uno anterior. Sin ella, al borrar una foto y subir otra
     * con el mismo nombre, la nueva reutilizaba la misma URL y la tienda (que guarda las
     * imágenes optimizadas 30 días por URL, ver next.config.ts) y los navegadores seguían
     * enseñando la vieja. La preview se deriva de este nombre, así que también cambia.
     */
    generateSourceFileName(ctx: RequestContext, originalFileName: string, conflictFileName?: string): string {
        return super.generateSourceFileName(ctx, withUniqueToken(originalFileName), conflictFileName).replace(/\\/g, '/');
    }

    /**
     * Además, la preview de las imágenes raster se guarda en WebP
     * (webp-asset-preview-strategy.ts), así que su nombre lleva `.webp`: el servidor
     * de assets deduce el Content-Type de la extensión.
     */
    generatePreviewFileName(ctx: RequestContext, originalFileName: string, conflictFileName?: string): string {
        const fileName = super.generatePreviewFileName(ctx, originalFileName, conflictFileName).replace(/\\/g, '/');
        return hasWebpPreview(originalFileName) ? fileName.replace(/\.[^./]+$/, '.webp') : fileName;
    }
}

/** Añade `-<6 hex aleatorios>` antes de la extensión: `foto.png` → `foto-a3f91c.png`. */
export function withUniqueToken(fileName: string, token: string = randomBytes(3).toString('hex')): string {
    const dot = fileName.lastIndexOf('.');
    return dot > 0 ? `${fileName.slice(0, dot)}-${token}${fileName.slice(dot)}` : `${fileName}-${token}`;
}
