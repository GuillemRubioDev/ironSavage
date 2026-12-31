import {cacheLife, cacheTag} from 'next/cache';
import {query} from '@/platform/vendure/api';
import {GetActiveBannersQuery} from './banners-graphql';

/** Banner de portada tal como lo devuelve `activeBanners` (Marketing → Banners de portada). */
export interface PromoBanner {
    id: string;
    titleEs: string;
    titleEn: string;
    subtitleEs?: string | null;
    subtitleEn?: string | null;
    ctaLabelEs: string;
    ctaLabelEn: string;
    href: string;
    align: string;
    imageLayout: string;
    /** classic, flavours (carrusel de sabores de un producto) o wave. */
    design: string;
    productId?: string | null;
    stat1Value?: string | null;
    stat1LabelEs?: string | null;
    stat1LabelEn?: string | null;
    stat2Value?: string | null;
    stat2LabelEs?: string | null;
    stat2LabelEn?: string | null;
    stat3Value?: string | null;
    stat3LabelEs?: string | null;
    stat3LabelEn?: string | null;
    image?: {preview: string} | null;
}

export async function getActiveBanners(): Promise<PromoBanner[]> {
    'use cache';
    cacheLife('minutes');
    cacheTag('banners');

    const result = await query(GetActiveBannersQuery);
    // La copia local del esquema de gql.tada (src/graphql-env.d.ts) es anterior a la
    // consulta `activeBanners` del servidor, así que tipa este campo como `unknown`
    // hasta que se regenere contra el esquema real (`npx gql.tada generate-output`
    // desde apps/storefront; al probarlo en este entorno la CLI no dio salida ni
    // error, así que sigue pendiente. En ejecución funciona bien, comprobado contra
    // el servidor real).
    return result.data.activeBanners as PromoBanner[];
}
