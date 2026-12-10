import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import {Clock, Mail, MapPin, Phone} from 'lucide-react';
import {getRouteLocale} from '@/platform/i18n/server';
import {routing} from '@/platform/i18n/routing';
import {Link} from '@/platform/i18n/navigation';
import {buildCanonicalUrl, localizedPath} from '@/config/metadata';
import {COMPANY} from '@/config/company';
import {STORE_LOCATION, mapsEmbedUrl, mapsSearchUrl} from '@/config/store';
import {StoreMap} from '@/site/contact/store-map';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'Contact'});
    return {
        title: t('title'),
        description: t('intro'),
        alternates: {
            canonical: buildCanonicalUrl(localizedPath(locale, '/contacto')),
            languages: Object.fromEntries(routing.locales.map((l) => [l, buildCanonicalUrl(localizedPath(l, '/contacto'))])),
        },
    };
}

/** Página de contacto: formas de contactar, la tienda física con su mapa y atajos de ayuda. */
export default async function ContactPage() {
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'Contact'});
    const email = COMPANY.contactEmail;
    const phone = COMPANY.phone;

    const cardClass = 'flex gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/40';
    const iconClass = 'flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary';

    return (
        <>
            <header className="bg-brand text-brand-fg">
                <div className="container mx-auto px-4 py-10 md:py-14">
                    <h1 className="text-5xl md:text-6xl">{t('title')}</h1>
                    <p className="mt-4 max-w-2xl text-brand-muted">{t('intro')}</p>
                </div>
            </header>

            <div className="container mx-auto grid gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <div className="space-y-4">
                    {email && (
                        <a href={`mailto:${email}`} className={cardClass}>
                            <span className={iconClass}><Mail className="size-5" aria-hidden /></span>
                            <span>
                                <span className="block font-semibold">{t('email')}</span>
                                <span className="block break-all text-sm text-muted-foreground">{email}</span>
                                <span className="mt-1 block text-xs text-muted-foreground">{t('emailHint')}</span>
                            </span>
                        </a>
                    )}
                    {phone && (
                        <a href={`tel:${phone.replace(/\s+/g, '')}`} className={cardClass}>
                            <span className={iconClass}><Phone className="size-5" aria-hidden /></span>
                            <span>
                                <span className="block font-semibold">{t('phone')}</span>
                                <span className="block text-sm text-muted-foreground tabular-nums">{phone}</span>
                            </span>
                        </a>
                    )}
                    <div className={cardClass}>
                        <span className={iconClass}><Clock className="size-5" aria-hidden /></span>
                        <span>
                            <span className="block font-semibold">{t('responseTime')}</span>
                            <span className="block text-sm text-muted-foreground">{t('responseTimeText')}</span>
                        </span>
                    </div>

                    <div className="rounded-xl bg-muted/60 p-5 text-sm">
                        <p className="font-semibold">{t('beforeWriting')}</p>
                        <ul className="mt-2 space-y-1.5">
                            <li><Link href="/mi-cuenta/pedidos" className="text-primary underline-offset-2 hover:underline">{t('linkOrders')}</Link></li>
                            <li><Link href="/envios-y-devoluciones" className="text-primary underline-offset-2 hover:underline">{t('linkShipping')}</Link></li>
                            <li><Link href="/mi-cuenta/puntos" className="text-primary underline-offset-2 hover:underline">{t('linkPoints')}</Link></li>
                        </ul>
                    </div>
                </div>

                {STORE_LOCATION && (
                    <section aria-labelledby="tienda-fisica" className="space-y-4">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 id="tienda-fisica" className="text-3xl">{t('storeTitle')}</h2>
                                <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                                    {STORE_LOCATION.address}
                                </p>
                            </div>
                            <a
                                href={mapsSearchUrl(STORE_LOCATION.address)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-semibold text-primary underline-offset-2 hover:underline"
                            >
                                {t('openInMaps')}
                            </a>
                        </div>
                        <StoreMap
                            embedUrl={mapsEmbedUrl(STORE_LOCATION.address)}
                            title={t('mapTitle', {name: STORE_LOCATION.name})}
                            loadLabel={t('loadMap')}
                            notice={t('mapNotice')}
                        />
                    </section>
                )}
            </div>
        </>
    );
}
