import {cacheLife, cacheTag} from 'next/cache';
import {query} from '@/platform/vendure/api';
import {graphql} from '@/platform/vendure/graphql';
import {loadQuickAddProduct} from '@/features/products/quick-add-data';

const ProductSlugByIdQuery = graphql(`
    query BannerProductSlug($id: ID!) {
        product(id: $id) {
            slug
        }
    }
`);

/** Un sabor del carrusel de la portada (diseño «flavours» de los banners). */
export interface HeroFlavour {
    name: string;
    /** Palabra enorme que va detrás del bote. */
    word: string;
    imageUrl: string;
    /** Color de fondo: el «Color de muestra» de la opción en Vendure. */
    color: string;
    /** Color del texto pequeño encima de ese fondo (oscuro sobre claros, blanco sobre oscuros). */
    ink: string;
    wordColor: string;
}

export interface HeroFlavourProduct {
    name: string;
    slug: string;
    /** Precio más bajo con IVA, en céntimos, para «desde …». */
    priceFrom: number | null;
    currencyCode: string;
    flavours: HeroFlavour[];
}

/** Colores de reserva para sabores que aún no tienen «Color de muestra». */
const FALLBACK_COLORS = ['#5b3626', '#c4955c', '#f2a9b9', '#f0d78a', '#8a5a3b', '#eadcc2'];

/** Luminancia relativa (0 negro, 1 blanco) de un color #rrggbb. */
function luminance(hex: string): number {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const [r, g, b] = c.map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * La palabra grande: el nombre si es corto; si no, la primera palabra o, cuando esa la
 * comparten varios sabores («Chocolate blanco», «Chocolate con almendra»), la última.
 */
export function pickFlavourWord(name: string, allNames: string[]): string {
    if (name.length <= 10) return name;
    const words = name.split(/\s+/);
    const first = words[0];
    const shared = allNames.filter(n => n !== name && n.split(/\s+/)[0] === first).length > 0;
    return shared ? words[words.length - 1] : first;
}

/**
 * Sabores del producto de un banner: el grupo de opciones con colores de muestra (o
 * el que se llame «Sabor»/«Flavour», o el último). Un sabor por opción, con la foto de
 * la primera de sus variantes que tenga foto; los sabores sin foto no salen. Se
 * revalida con el producto y con los banners.
 */
export async function getBannerFlavours(productId: string, locale: string, currencyCode: string): Promise<HeroFlavourProduct | null> {
    'use cache';
    cacheLife('hours');
    cacheTag('banners');
    cacheTag('products');

    const {data} = await query(ProductSlugByIdQuery, {id: productId}, {languageCode: locale});
    const slug = data.product?.slug;
    if (!slug) return null;
    const product = await loadQuickAddProduct(slug, locale, currencyCode);
    if (!product) return null;

    const groups = product.optionGroups;
    const group =
        groups.find(g => g.options.some(o => o.swatchColor)) ??
        groups.find(g => /sabor|flavou?r/i.test(g.name)) ??
        groups[groups.length - 1];
    const names = group?.options.map(o => o.name) ?? [];

    const flavours: HeroFlavour[] = [];
    (group?.options ?? []).forEach((option, i) => {
        const variant = product.variants.find(v => v.imageUrl && v.options.some(o => o.id === option.id));
        if (!variant?.imageUrl) return;
        const color = option.swatchColor ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
        const light = luminance(color) > 0.4;
        flavours.push({
            name: option.name,
            word: pickFlavourWord(option.name, names),
            imageUrl: variant.imageUrl,
            color,
            ink: light ? '#1f150a' : '#ffffff',
            wordColor: light ? 'rgb(255 255 255 / 0.6)' : 'rgb(255 255 255 / 0.14)',
        });
    });
    // Sin grupo de sabores (producto simple): un único «sabor» con la foto del producto.
    if (flavours.length === 0 && product.imageUrl) {
        flavours.push({name: product.name, word: product.name.split(/\s+/)[0], imageUrl: product.imageUrl, color: FALLBACK_COLORS[0], ink: '#ffffff', wordColor: 'rgb(255 255 255 / 0.14)'});
    }
    if (flavours.length === 0) return null;

    const prices = product.variants.map(v => v.priceWithTax);
    return {
        name: product.name,
        slug: product.slug,
        priceFrom: prices.length ? Math.min(...prices) : null,
        currencyCode,
        flavours,
    };
}
