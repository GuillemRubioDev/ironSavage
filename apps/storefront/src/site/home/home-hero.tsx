import {Suspense} from 'react';
import {getTranslations} from 'next-intl/server';
import {HeroBanner} from '@/site/home/hero-banner';
import {FlavourHero} from '@/site/home/flavour-hero';
import type {HeroSlide} from '@/site/home/flavour-hero';
import {WaveHero} from '@/site/home/wave-hero';
import {getBannerFlavours} from '@/site/home/banner-flavours';
import {getActiveCurrencyCode} from '@/features/currency/currency-server';
import type {PromoBanner} from '@/site/home/banners-data';

type Fallback = {title: string; highlight: string; subtitle: string; cta: string};
type BannerText = {title: string; subtitle: string | null; cta: string; href: string};

const HERO_HEIGHT = 'clamp(620px, calc(100svh - 96px), 900px)';

/**
 * Portada: un único carrusel con todos los banners activos (Marketing → Banners de
 * portada), en el orden de su posición. Un banner «Sabores» aporta una diapositiva por
 * sabor; un clásico o un wave, una. Sin banners se pinta el de marca, y un único banner
 * que no sea de sabores se enseña fijo.
 */
export async function HomeHero({banners, locale, fallback}: {banners: PromoBanner[]; locale: string; fallback: Fallback}) {
    if (banners.length === 0) return <HeroBanner banner={null} locale={locale} fallback={fallback} />;
    if (banners.length === 1 && banners[0].design !== 'flavours') {
        return <StaticBanner banner={banners[0]} text={bannerText(banners[0], locale)} locale={locale} fallback={fallback} />;
    }
    // Los sabores llevan el precio en la moneda del visitante, que sale de su cookie: va
    // en Suspense con un hueco del mismo alto mientras carga.
    return (
        <Suspense fallback={<div className="bg-brand" style={{height: HERO_HEIGHT}} />}>
            <HeroCarousel banners={banners} locale={locale} fallback={fallback} />
        </Suspense>
    );
}

function bannerText(banner: PromoBanner, locale: string): BannerText {
    const es = locale === 'es';
    return {
        title: es ? banner.titleEs : banner.titleEn,
        subtitle: (es ? banner.subtitleEs : banner.subtitleEn) ?? null,
        cta: es ? banner.ctaLabelEs : banner.ctaLabelEn,
        href: banner.href,
    };
}

/** Un banner clásico o wave pintado entero (con su texto y su botón). */
function StaticBanner({banner, text, locale, fallback}: {banner: PromoBanner; text: BannerText; locale: string; fallback: Fallback}) {
    if (banner.design === 'wave') {
        const es = locale === 'es';
        const stats = ([1, 2, 3] as const)
            .map(n => ({
                value: banner[`stat${n}Value`]?.trim() ?? '',
                label: (es ? banner[`stat${n}LabelEs`] : banner[`stat${n}LabelEn`])?.trim() ?? '',
            }))
            .filter(s => s.value);
        return <WaveHero {...text} stats={stats} />;
    }
    return <HeroBanner banner={{...banner, design: 'classic'}} locale={locale} fallback={fallback} />;
}

async function HeroCarousel({banners, locale, fallback}: {banners: PromoBanner[]; locale: string; fallback: Fallback}) {
    const currencyCode = await getActiveCurrencyCode();
    const t = await getTranslations({locale, namespace: 'Hero'});
    const slides: HeroSlide[] = [];

    for (const banner of banners) {
        const text = bannerText(banner, locale);
        const product =
            banner.design === 'flavours' && banner.productId
                ? await getBannerFlavours(String(banner.productId), locale, currencyCode)
                : null;
        if (product) {
            for (const flavour of product.flavours) {
                slides.push({
                    kind: 'flavour',
                    key: `${banner.id}-${flavour.name}`,
                    flavour,
                    productName: product.name,
                    ...text,
                    priceFrom: product.priceFrom,
                    currencyCode: product.currencyCode,
                });
            }
            continue;
        }
        // Clásico, wave, o de sabores sin producto o sin fotos: se enseña como banner entero
        // en vez de romper la portada.
        slides.push({
            kind: 'custom',
            key: String(banner.id),
            label: text.title,
            color: banner.design === 'wave' ? '#000000' : '#0c0c0e',
            node: <StaticBanner banner={banner} text={text} locale={locale} fallback={fallback} />,
        });
    }

    return (
        <FlavourHero
            slides={slides}
            labels={{previous: t('flavourPrevious'), next: t('flavourNext'), from: t('priceFrom'), carousel: t('carousel'), region: t('bannersRegion')}}
        />
    );
}
