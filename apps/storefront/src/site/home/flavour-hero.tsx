'use client';

/**
 * Carrusel único de la portada. Junta en una sola fila todos los banners activos
 * (Marketing → Banners de portada): cada sabor de un banner «Sabores» es una diapositiva
 * (inunda la pantalla con su color, pone su nombre enorme detrás del bote y entra con
 * un barrido de panel, inspirado en el «Smoothie Slider» de MotionSites) y cada banner
 * clásico o wave es otra. Los datos salen de Vendure (home-hero.tsx y
 * banner-flavours.ts); aquí solo está la presentación.
 */

import {useCallback, useEffect, useRef, useState} from 'react';
import type {CSSProperties, ReactNode} from 'react';
import {Link} from '@/platform/i18n/navigation';
import {Price} from '@/features/pricing/price';
import type {HeroFlavour} from '@/site/home/banner-flavours';

/** Un sabor de un banner «Sabores», con los textos y el enlace de su banner. */
export interface FlavourSlide {
    kind: 'flavour';
    key: string;
    flavour: HeroFlavour;
    productName: string;
    title: string;
    subtitle: string | null;
    cta: string;
    href: string;
    priceFrom: number | null;
    currencyCode: string;
}

/** Un banner clásico o wave, ya pintado (lleva su propio texto y botón). */
export interface CustomSlide {
    kind: 'custom';
    key: string;
    label: string;
    color: string;
    node: ReactNode;
}

export type HeroSlide = FlavourSlide | CustomSlide;

export interface FlavourHeroProps {
    slides: HeroSlide[];
    labels: {previous: string; next: string; from: string; carousel: string; region: string};
}

const slideColor = (s: HeroSlide) => (s.kind === 'flavour' ? s.flavour.color : s.color);
const slideLabel = (s: HeroSlide) => (s.kind === 'flavour' ? `${s.productName} · ${s.flavour.name}` : s.label);

const AUTO_MS = 4500;
const WIPE_MS = 900;

export function FlavourHero({slides, labels}: FlavourHeroProps) {
    const count = slides.length;
    const [index, setIndex] = useState(0);
    const [prev, setPrev] = useState<number | null>(null);
    const [dir, setDir] = useState<1 | -1>(1);
    const paused = useRef(false);
    const touchX = useRef<number | null>(null);

    const go = useCallback(
        (next: number, d: 1 | -1) => {
            setIndex(current => {
                const target = (next + count) % count;
                if (target === current) return current;
                setPrev(current);
                setDir(d);
                return target;
            });
        },
        [count],
    );

    useEffect(() => {
        if (prev === null) return;
        const t = setTimeout(() => setPrev(null), WIPE_MS);
        return () => clearTimeout(t);
    }, [prev, index]);

    useEffect(() => {
        if (count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const t = setInterval(() => {
            if (!paused.current) go(index + 1, 1);
        }, AUTO_MS);
        return () => clearInterval(t);
    }, [index, go, count]);

    const current = slides[index] ?? slides[0];
    const f = current.kind === 'flavour' ? current : null;

    return (
        <section
            className="relative isolate overflow-hidden"
            style={{height: 'clamp(620px, calc(100svh - 96px), 900px)', background: slideColor(current), transition: `background ${WIPE_MS}ms`}}
            aria-roledescription={labels.carousel}
            aria-label={labels.region}
            onMouseEnter={() => (paused.current = true)}
            onMouseLeave={() => (paused.current = false)}
            onTouchStart={e => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={e => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
                touchX.current = null;
            }}
        >
            <style>{KEYFRAMES}</style>
            {slides.map((sl, i) => (
                <Slide key={sl.key} slide={sl} state={i === index ? 'in' : i === prev ? 'out' : 'hidden'} dir={dir} />
            ))}

            {/* Texto de la diapositiva de sabor encima del bote. El relleno inferior deja sitio a la fila de categorías, que se superpone. */}
            {f && (
                <div className="pointer-events-none absolute inset-0 z-20">
                    <div className="container mx-auto flex h-full flex-col justify-between px-4 pb-32 pt-8 md:pb-40 md:pt-12" style={{color: f.flavour.ink, transition: `color ${WIPE_MS}ms`}}>
                        <div className="max-w-[24rem]">
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] opacity-80">{f.productName}</p>
                            <h1 className="mt-3 font-display text-3xl font-extrabold uppercase italic leading-[0.9] md:text-6xl">{f.title}</h1>
                            {f.subtitle && <p className="mt-3 text-sm leading-relaxed opacity-85 md:mt-4 md:text-base">{f.subtitle}</p>}
                        </div>

                        <div className="pointer-events-auto flex items-end justify-between gap-6">
                            <div>
                                <p className="font-display text-2xl font-extrabold uppercase italic md:text-3xl">{f.flavour.name}</p>
                                {f.priceFrom !== null && (
                                    <p className="text-sm opacity-80">
                                        {labels.from} <Price value={f.priceFrom} currencyCode={f.currencyCode} />
                                    </p>
                                )}
                            </div>
                            <Link
                                href={f.href}
                                className="rounded-md bg-primary-solid px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
                            >
                                {f.cta}
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {count > 1 && (
                <div className="absolute inset-x-0 bottom-24 z-30 flex items-center justify-center gap-1.5 md:bottom-31 md:gap-2">
                    <button type="button" aria-label={labels.previous} onClick={() => go(index - 1, -1)} className="hidden size-9 md:grid place-items-center rounded-full bg-black/20 text-white backdrop-blur transition hover:bg-black/40">‹</button>
                    {slides.map((sl, i) => (
                        <button
                            key={sl.key}
                            type="button"
                            aria-label={slideLabel(sl)}
                            aria-current={i === index}
                            onClick={() => go(i, i > index ? 1 : -1)}
                            className="h-1.5 rounded-full bg-white/50 transition-all hover:bg-white/80 md:h-2"
                            style={{width: i === index ? 22 : 6, background: i === index ? '#fff' : undefined}}
                        />
                    ))}
                    <button type="button" aria-label={labels.next} onClick={() => go(index + 1, 1)} className="hidden size-9 md:grid place-items-center rounded-full bg-black/20 text-white backdrop-blur transition hover:bg-black/40">›</button>
                </div>
            )}
        </section>
    );
}

/**
 * Tamaño de la palabra de fondo: grande, pero nunca más ancha que la pantalla (≈0,6 em por letra).
 * En el móvil va apoyada encima del bote (que ocupa casi todo el ancho y la taparía) y también
 * se limita por la altura, para no pisar el texto en pantallas bajas.
 */
function wordSize(word: string): CSSProperties {
    const fit = Math.round(150 / Math.max(word.length, 1));
    return {
        ['--ws' as string]: `min(clamp(64px, 21vw, 360px), ${fit}vw)`,
        ['--ws-m' as string]: `min(21vw, ${fit}vw, 9svh)`,
    };
}

function Slide({slide, state, dir}: {slide: HeroSlide; state: 'in' | 'out' | 'hidden'; dir: 1 | -1}) {
    if (state === 'hidden') return null;
    const entering = state === 'in';
    // Barrido de panel: la diapositiva que entra se descubre desde un lado; la que sale se queda debajo.
    const style: CSSProperties = {
        background: slideColor(slide),
        animation: entering ? `fh-wipe-in ${WIPE_MS}ms cubic-bezier(.7,0,.2,1) both` : undefined,
        zIndex: entering ? 2 : 1,
        ['--fh-from' as string]: dir === 1 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
    };
    if (slide.kind === 'custom') {
        // Banner clásico o wave: ocupa todo el alto; solo el visible es interactivo.
        return (
            <div className="absolute inset-0 overflow-hidden [&>section]:h-full" style={style} aria-hidden={!entering} inert={!entering}>
                {slide.node}
            </div>
        );
    }
    const flavour = slide.flavour;
    const shift = entering ? `fh-drift-in-${dir === 1 ? 'r' : 'l'}` : `fh-drift-out-${dir === 1 ? 'l' : 'r'}`;
    return (
        <div className="absolute inset-0" style={style} aria-hidden={!entering}>
            <div
                className="absolute inset-x-0 bottom-[58%] select-none whitespace-nowrap text-center font-display font-extrabold uppercase italic leading-none text-(length:--ws-m) md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:text-(length:--ws)"
                style={{...wordSize(flavour.word), color: flavour.wordColor, animation: `${shift} ${WIPE_MS + 200}ms cubic-bezier(.2,.7,.2,1) both`, ['--d' as string]: '22vw'}}
            >
                {flavour.word}
            </div>
            <div className="absolute left-1/2 top-[76%] h-[3%] w-[30%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-md md:w-[18%]" />
            <img
                src={flavour.imageUrl}
                alt={flavour.name}
                className="absolute left-1/2 top-[59%] h-[36%] max-h-155 w-auto -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)] md:top-[44%] md:h-[64%]"
                style={{animation: `${shift} ${WIPE_MS + 100}ms cubic-bezier(.2,.7,.2,1) both`, ['--d' as string]: '12vw'}}
                draggable={false}
            />
        </div>
    );
}

const KEYFRAMES = `
@keyframes fh-wipe-in { from { clip-path: var(--fh-from); } to { clip-path: inset(0 0 0 0); } }
@keyframes fh-drift-in-r { from { transform: translateX(var(--d)); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes fh-drift-in-l { from { transform: translateX(calc(var(--d) * -1)); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes fh-drift-out-l { from { transform: none; } to { transform: translateX(calc(var(--d) * -0.5)); } }
@keyframes fh-drift-out-r { from { transform: none; } to { transform: translateX(calc(var(--d) * 0.5)); } }
@media (prefers-reduced-motion: reduce) { [style*="fh-"] { animation: none !important; } }
`;
