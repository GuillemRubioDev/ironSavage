import {Suspense} from 'react';
import {SearchX} from 'lucide-react';
import {getTranslations} from 'next-intl/server';
import {getRouteLocale} from '@/platform/i18n/server';
import {localizedPath} from '@/config/metadata';
import {getTopCollections} from '@/features/collections/data';
import {FeaturedProducts} from '@/features/products/featured-products';
import {ActiveFilters} from '@/features/search/active-filters';
import {Link} from '@/platform/i18n/navigation';
import {Button} from '@/components/ui/button';

/**
 * Estado vacío de los listados y la búsqueda: en vez de una línea de texto, ayuda a
 * seguir comprando. Explica qué ha pasado, deja quitar los filtros, ofrece buscar otra
 * vez (formulario GET normal: funciona sin JavaScript), propone las categorías
 * principales y enseña productos destacados.
 */
export async function NoResults({term, facetValues}: {
    /** Lo que buscó el cliente (solo en /search). */
    term?: string;
    facetValues: Array<{id: string; name: string}>;
}) {
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'NoResults'});
    const collections = await getTopCollections(locale);
    const searchAction = localizedPath(locale, '/search');

    return (
        <div className="space-y-12">
            <section className="relative overflow-hidden rounded-2xl border bg-card px-6 py-12 text-center md:px-12">
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_60%)]" />
                <div className="relative mx-auto flex max-w-xl flex-col items-center gap-5">
                    <span className="animate-pop-in flex size-16 items-center justify-center rounded-full bg-primary-solid text-white shadow-lg">
                        <SearchX className="size-8" aria-hidden />
                    </span>
                    <h2 className="text-4xl md:text-5xl">
                        {term ? t('titleWithTerm', {term}) : t('title')}
                    </h2>
                    <p className="text-muted-foreground">{term ? t('textWithTerm') : t('text')}</p>

                    <ActiveFilters facetValues={facetValues} />

                    <form action={searchAction} method="get" role="search" className="flex w-full max-w-md gap-2">
                        <label htmlFor="no-results-q" className="sr-only">{t('searchLabel')}</label>
                        <input
                            id="no-results-q"
                            name="q"
                            type="search"
                            required
                            defaultValue={term}
                            placeholder={t('searchPlaceholder')}
                            className="h-11 min-w-0 flex-1 rounded-lg border bg-background px-4 text-sm outline-none transition-colors focus:border-primary"
                        />
                        <Button type="submit" className="h-11 px-5">{t('searchButton')}</Button>
                    </form>

                    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                        <li>{t('tipSpelling')}</li>
                        <li>{t('tipGeneral')}</li>
                        <li>{t('tipFilters')}</li>
                    </ul>
                </div>
            </section>

            {collections.length > 0 && (
                <section className="text-center">
                    <h3 className="text-2xl">{t('browseCategories')}</h3>
                    <ul className="mt-4 flex flex-wrap justify-center gap-2">
                        {collections.map(collection => (
                            <li key={collection.id}>
                                <Link
                                    href={`/categorias/${collection.slug}`}
                                    className="press inline-flex rounded-full border bg-card px-4 py-2 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
                                >
                                    {collection.name}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link
                                href="/productos"
                                className="press inline-flex rounded-full bg-primary-solid px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                            >
                                {t('viewAll')}
                            </Link>
                        </li>
                    </ul>
                </section>
            )}

            <Suspense fallback={null}>
                <FeaturedProducts />
            </Suspense>
        </div>
    );
}
