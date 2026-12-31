import {Suspense} from 'react';
import {getTranslations} from 'next-intl/server';
import {HeroBanner} from '@/site/home/hero-banner';
import {FlavourHero} from '@/site/home/flavour-hero';
import {WaveHero} from '@/site/home/wave-hero';
import {BannerRotator} from '@/site/home/banner-rotator';
import {getBannerFlavours} from '@/site/home/banner-flavours';
import {getActiveCurrencyCode} from '@/features/currency/currency-server';
import type {PromoBanner} from '@/site/home/banners-data';

type Fallback = {title: string; highlight: string; subtitle: string; cta: string};

/**
 * Portada: si hay varios banners activos los va alternando (BannerRotator); si hay uno
 * solo, lo enseña fijo. Cada banner se pinta según su «Diseño» (HomeHeroSlide).
 */
export async function HomeHero({banners, locale, fallback}: {banners: PromoBanner[]; locale: string; fallback: Fallback}) {
    if (banners.length < 2) return <HomeHeroSlide banner={banners[0] ?? null} locale={locale} fallback={fallback} />;
    const t = await getTranslations({locale, namespace: 'Hero'});
    return (
        <BannerRotator
            labels={{region: t('bannersRegion'), slide: t('bannerSlide')}}
            slides={banners.map(b => <HomeHeroSlide key={b.id} banner={b} locale={locale} fallback={fallback} />)}
        />
    );
}

/**
 * Un banner según el «Diseño» elegido en Marketing → Banners de portada: clásico
 * (imagen y texto), sabores (carrusel de un producto) o wave. El de sabores necesita la
 * moneda del visitante, que sale de su cookie, así que va en Suspense con un hueco del
 * mismo alto mientras carga.
 */
function HomeHeroSlide({banner, locale, fallback}: {banner: PromoBanner | null; locale: string; fallback: Fallback}) {
    const es = locale === 'es';
    const text = banner && {
        title: es ? banner.titleEs : banner.titleEn,
        subtitle: (es ? banner.subtitleEs : banner.subtitleEn) ?? null,
        cta: es ? banner.ctaLabelEs : banner.ctaLabelEn,
        href: banner.href,
    };

    if (banner && text && banner.design === 'wave') {
        const stats = ([1, 2, 3] as const)
            .map(n => ({
                value: banner[`stat${n}Value`]?.trim() ?? '',
                label: (es ? banner[`stat${n}LabelEs`] : banner[`stat${n}LabelEn`])?.trim() ?? '',
            }))
            .filter(s => s.value);
        return <WaveHero {...text} stats={stats} />;
    }

    if (banner && text && banner.design === 'flavours' && banner.productId) {
        return (
            <Suspense fallback={<div className="bg-brand" style={{height: 'clamp(620px, calc(100svh - 96px), 900px)'}} />}>
                <FlavourBanner banner={banner} text={text} locale={locale} fallback={fallback} />
            </Suspense>
        );
    }

    return <HeroBanner banner={banner} locale={locale} fallback={fallback} />;
}

async function FlavourBanner({banner, text, locale, fallback}: {
    banner: PromoBanner;
    text: {title: string; subtitle: string | null; cta: string; href: string};
    locale: string;
    fallback: Fallback;
}) {
    const currencyCode = await getActiveCurrencyCode();
    const product = await getBannerFlavours(String(banner.productId), locale, currencyCode);
    // Producto borrado, oculto o sin fotos de sabores: se enseña como banner clásico.
    if (!product) return <HeroBanner banner={{...banner, design: 'classic'}} locale={locale} fallback={fallback} />;
    const t = await getTranslations({locale, namespace: 'Hero'});
    return (
        <FlavourHero
            {...text}
            productName={product.name}
            priceFrom={product.priceFrom}
            currencyCode={product.currencyCode}
            flavours={product.flavours}
            labels={{previous: t('flavourPrevious'), next: t('flavourNext'), from: t('priceFrom'), carousel: t('carousel')}}
        />
    );
}
