import {Fragment, type ReactNode, type SVGProps} from 'react';
import {getTranslations} from 'next-intl/server';
import {GlassWater, Timer, TriangleAlert} from 'lucide-react';
import {Reveal} from '@/components/motion/reveal';

export interface FoodInformationData {
    isFoodSupplement?: boolean | null;
    foodIngredients?: string | null;
    foodAllergens?: string | null;
    foodNutrition?: string | null;
    foodDirections?: string | null;
    foodWarnings?: string | null;
    foodStorage?: string | null;
    foodOrigin?: string | null;
    foodOperator?: string | null;
}

/*
 * Información alimentaria obligatoria de la ficha (Reg. (UE) 1169/2011 art. 14:
 * disponible antes de comprar), siempre a la vista. Arriba, «Cómo se prepara» con
 * dibujos sacados del modo de empleo; debajo, a dos columnas, la tabla nutricional y
 * las tarjetas de ingredientes, alérgenos, advertencias, conservación y otros datos.
 * Solo aparecen los bloques rellenos; en los complementos alimenticios se añaden
 * siempre las advertencias del RD 1487/2009.
 */

/** Las palabras en mayúsculas (≥ 2 letras) son alérgenos por convención: en negrita (Reg. 1169/2011 art. 21). */
function highlightAllergens(text: string): ReactNode[] {
    return text.split(/(\b[A-ZÁÉÍÓÚÜÑ]{2,}(?:\s+[A-ZÁÉÍÓÚÜÑ]{2,})*\b)/u).map((part, i) =>
        i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : <Fragment key={i}>{part}</Fragment>,
    );
}

function parseNutrition(text: string): {header: string[] | null; rows: string[][]} | null {
    const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((c) => c.trim()));
    if (!rows.length || rows.every((r) => r.length < 2)) return null;
    const [first] = rows;
    const looksLikeHeader = /^(nutriente|nutrient|informaci[oó]n|valor(es)? medio|typical values)/i.test(first[0])
        || first.slice(1).some((c) => /^(por|per)( |$)/i.test(c));
    const header = looksLikeHeader ? first : null;
    return {header, rows: header ? rows.slice(1) : rows};
}

/** Cacito dosificador con polvo (no existe en lucide). */
function ScoopIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...props}>
            <path d="M2.5 11h11a5.5 5.5 0 0 1-11 0z" />
            <path d="M4 11c1-2.2 2.6-3.2 4-3.2S11 8.8 12 11" />
            <path d="M13.5 11.5 21.5 8" strokeWidth={2.4} />
        </svg>
    );
}

/** Coctelera (shaker) con líneas de movimiento (no existe en lucide). */
function ShakerIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...props}>
            <path d="M10 2.5h4v2.5h-4z" />
            <path d="M8 5h8v3H8z" />
            <path d="M8.5 8h7l-.8 12.2a1.5 1.5 0 0 1-1.5 1.3h-2.4a1.5 1.5 0 0 1-1.5-1.3z" />
            <path d="M9 13h6" />
            <path d="M3 9.5l2 1M3 14h2M3 18.5l2-1M21 9.5l-2 1M21 14h-2M21 18.5l-2-1" />
        </svg>
    );
}

type Step = {icon: ReactNode; title: string; caption?: string};
type Translate = (key: string, values?: Record<string, string | number>) => string;

/**
 * Saca del texto del modo de empleo (campo libre del panel, en español o en inglés)
 * los pasos con dibujo: cantidad de producto, líquido, agitar y cuándo tomarlo. Lo que
 * no se reconoce se omite: el texto completo se muestra siempre debajo.
 */
function parseDirections(text: string, t: Translate) {
    const grams = text.match(/(\d+(?:[.,]\d+)?)\s*g\b/i)?.[1];
    const unit = text.match(/\(\s*(\d+)\s*(cacitos?|cazos?|medidas?|scoops?|dosis|doses?|servings?)\s*\)/i);
    const ml = text.match(/(\d+)\s*ml\b/i)?.[1];
    const liquid = text.match(/ml (?:de|of) ([^.,;]+?)(?=\s+(?:y|and)\s+(?:agitar|tomar|shake|take|drink)|[.,;]|$)/i)?.[1]
        ?? (/\ben agua\b/i.test(text) ? 'agua' : /\bin water\b/i.test(text) ? 'water' : undefined);
    const shake = text.match(/(?:agitar|shake)(?:\s+(?:durante|for)\s+|\s+)?(\d+)?\s*(?:segundos|seconds|s)?\b/i);
    const when = text.match(/(\d+\s*(?:minutos|minutes) (?:antes de entrenar|before training)|antes o después de entrenar|before or after training|antes de entrenar|before training|después de entrenar|after training|en el desayuno y después del entrenamiento|at breakfast and after training)/i)?.[1];
    const daily = text.match(/(?:dosis diaria recomendada|recommended daily dose):\s*([^.]+)/i)?.[1];
    const servings = text.match(/(\d+)\s*(?:servicios|tomas|dosis|servings|doses)\s*(?:por envase|per (?:tub|container|pack))/i)?.[1];

    const steps: Step[] = [];
    if (grams) {
        const count = unit ? Number(unit[1]) : 1;
        const isScoop = !unit || /^(cacito|cazo|medida|scoop)/i.test(unit[2]);
        steps.push({icon: <ScoopIcon className="size-10" />, title: t(isScoop ? 'prepare.scoops' : 'prepare.doses', {count}), caption: t('prepare.grams', {grams})});
    }
    if (ml || liquid) steps.push({icon: <GlassWater className="size-10" strokeWidth={1.6} />, title: ml ? `${ml} ml` : t('prepare.water'), caption: ml && liquid ? t('prepare.liquidOf', {liquid}) : undefined});
    steps.push(shake?.[1]
        ? {icon: <ShakerIcon className="size-10" />, title: t('prepare.shake', {seconds: shake[1]}), caption: t('prepare.shakeCaption')}
        : {icon: <ShakerIcon className="size-10" />, title: t('prepare.mix'), caption: t('prepare.mixCaption')});
    if (when) {
        const title = when.replace(/^(\d+)\s*(?:minutos|minutes)/i, '$1 min').replace(/^(?:en el|at) /i, '');
        steps.push({icon: <Timer className="size-10" strokeWidth={1.6} />, title: title.charAt(0).toUpperCase() + title.slice(1), caption: t('prepare.whenCaption')});
    }

    return {steps, daily: daily?.trim(), servings: servings ? Number(servings) : undefined};
}

function Card({title, children, tone = 'default'}: {title?: string; children: ReactNode; tone?: 'default' | 'warn'}) {
    return (
        <div className={tone === 'warn'
            ? 'flex gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm'
            : 'rounded-2xl border border-border/60 bg-muted/40 p-5'}
        >
            {tone === 'warn' && <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />}
            <div className="min-w-0">
                {title && <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-foreground">{title}</h3>}
                {children}
            </div>
        </div>
    );
}

const text = 'texto-justificado text-sm leading-relaxed text-muted-foreground whitespace-pre-line';

export async function FoodInformation({locale, data}: {locale: string; data: FoodInformationData}) {
    const t = await getTranslations({locale, namespace: 'Product.food'});
    const parsed = data.foodNutrition?.trim() ? parseNutrition(data.foodNutrition) : null;
    const nutrition = parsed && !parsed.header
        ? {...parsed, header: [t('nutrientColumn'), t('per100'), t('perServing')].slice(0, Math.max(2, Math.min(3, ...parsed.rows.map((r) => r.length))))}
        : parsed;
    const directions = data.foodDirections?.trim() ? parseDirections(data.foodDirections, t as unknown as Translate) : null;
    const warnings = [
        ...(data.foodWarnings?.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) ?? []),
        ...(data.isFoodSupplement ? [t('legalWarnings.dose'), t('legalWarnings.diet'), t('legalWarnings.children')] : []),
    ];
    const other = [data.foodOrigin?.trim() && `${t('origin')}: ${data.foodOrigin}`, data.foodOperator?.trim() && `${t('operator')}: ${data.foodOperator}`].filter(Boolean).join('\n');

    if (!nutrition && !directions && !data.foodIngredients?.trim() && !data.foodAllergens?.trim() && !warnings.length) return null;

    return (
        <section id="informacion-nutricional" className="container mx-auto px-4 pb-16 pt-16 md:pb-24 md:pt-20">
            <Reveal>
                <h2 className="mb-8 text-4xl md:text-5xl">{t('section.title')} <span className="text-primary">{t('section.highlight')}</span></h2>

                {directions && directions.steps.length > 1 && (
                    <div className="mb-8 rounded-2xl bg-brand p-6 text-brand-fg md:p-8">
                        <h3 className="mb-6 text-sm font-semibold uppercase tracking-wide text-brand-muted">{t('prepare.title')}</h3>
                        <ol className="grid gap-5 sm:grid-cols-2 md:flex md:items-start md:justify-between md:gap-4">
                            {directions.steps.map((step, i) => (
                                <li key={i} className="flex flex-1 items-start gap-3 md:flex-col md:items-center md:text-center">
                                    <div className="relative grid size-16 shrink-0 place-items-center rounded-full border border-brand-line bg-brand-surface text-primary-text md:size-20">
                                        {step.icon}
                                        <span className="absolute -left-1 -top-1 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                                    </div>
                                    <div className="pt-1 md:pt-2">
                                        <p className="font-display text-xl font-extrabold uppercase italic leading-tight md:text-2xl">{step.title}</p>
                                        {step.caption && <p className="text-sm text-brand-muted">{step.caption}</p>}
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-6 text-justify hyphens-auto text-sm leading-relaxed text-brand-muted"><span className="font-semibold text-brand-fg">{t('directions')}: </span>{data.foodDirections}</p>
                        {(directions.daily || directions.servings) && (
                            <div className="mt-6 flex flex-wrap gap-2 border-t border-brand-line pt-5 text-sm">
                                {directions.daily && <span className="rounded-full bg-brand-surface px-3 py-1">{t('prepare.daily')} <strong>{directions.daily}</strong></span>}
                                {directions.servings && <span className="rounded-full bg-brand-surface px-3 py-1">{t('prepare.servings', {count: directions.servings})}</span>}
                            </div>
                        )}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
                    <div className="min-w-0 space-y-4">
                        {nutrition && (
                            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                                <div className="flex items-baseline justify-between gap-4 bg-brand px-5 py-4 text-brand-fg">
                                    <h3 className="font-display text-xl font-extrabold uppercase italic tracking-tight">{t('nutrition')}</h3>
                                    <span className="text-xs text-brand-muted">{t('nutrientColumn')}</span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        {nutrition.header && (
                                            <thead>
                                                <tr className="border-b-2 border-foreground/80">
                                                    {nutrition.header.map((h, i) => i === 0
                                                        ? <th key={i} scope="col" className="px-3 py-3 text-left text-xs sm:px-5 font-semibold uppercase tracking-wide text-muted-foreground"><span className="sr-only">{h}</span></th>
                                                        : <th key={i} scope="col" className="px-3 py-3 text-right text-xs sm:px-5 font-semibold uppercase tracking-wide text-foreground">{h}</th>)}
                                                </tr>
                                            </thead>
                                        )}
                                        <tbody>
                                            {nutrition.rows.map((row, r) => {
                                                const sub = /^de (las|los) cuales|^of which/i.test(row[0]);
                                                const star = /^prote[ií]nas?\b|^protein/i.test(row[0]);
                                                return (
                                                    <tr key={r} className={star
                                                        ? 'bg-emerald-500/10'
                                                        : `border-b border-border/70 ${sub ? '' : 'even:bg-muted/40'}`}
                                                    >
                                                        {row.map((cell, c) => c === 0
                                                            ? <th key={c} scope="row" className={`px-3 py-2.5 text-left sm:px-5 ${sub ? 'pl-6 sm:pl-9 text-xs font-normal text-muted-foreground' : star ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'font-semibold text-foreground'}`}>{cell}</th>
                                                            : <td key={c} className={`px-3 py-2.5 text-right tabular-nums sm:whitespace-nowrap sm:px-5 ${sub ? 'text-xs text-muted-foreground' : star ? 'text-base font-bold text-emerald-700 dark:text-emerald-400' : 'text-foreground/80'}`}>{cell}</td>)}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                        {data.foodStorage?.trim() && <Card title={t('storage')}><p className={text}>{data.foodStorage}</p></Card>}
                    </div>

                    <div className="min-w-0 space-y-4">
                        {data.foodIngredients?.trim() && (
                            <Card title={t('ingredients')}><p className={text}>{highlightAllergens(data.foodIngredients)}</p></Card>
                        )}
                        {data.foodAllergens?.trim() && (
                            <Card tone="warn"><p className="leading-relaxed text-foreground">{highlightAllergens(data.foodAllergens)}</p></Card>
                        )}
                        {data.foodDirections?.trim() && !(directions && directions.steps.length > 1) && (
                            <Card title={t('directions')}><p className={text}>{data.foodDirections}</p></Card>
                        )}
                        {warnings.length > 0 && (
                            <Card title={t('warnings')}>
                                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
                            </Card>
                        )}
                        {other && <Card title={t('otherInfo')}><p className={text}>{other}</p></Card>}
                    </div>
                </div>
            </Reveal>
        </section>
    );
}
