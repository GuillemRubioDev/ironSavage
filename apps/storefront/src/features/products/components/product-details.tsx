import {getTranslations} from 'next-intl/server';

/**
 * Descripción del producto junto a la galería, siempre a la vista (sin desplegable).
 * La información alimentaria obligatoria (tabla, ingredientes, alérgenos, modo de
 * empleo…) va en su propia sección más abajo: ver food-information.tsx.
 */
export async function ProductDetails({locale, description}: {locale: string; description: string}) {
    if (!description.trim()) return null;
    const t = await getTranslations({locale, namespace: 'Product.food'});

    return (
        <section className="w-full border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide">{t('description')}</h2>
            <div
                className="prose prose-sm max-w-none space-y-3 text-muted-foreground [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_li]:leading-relaxed [&_li]:marker:text-primary [&_li>p]:m-0 [&_strong]:text-foreground"
                dangerouslySetInnerHTML={{__html: description}}
            />
        </section>
    );
}
