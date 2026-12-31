'use client';

import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';

/** Tiempo que se queda cada banner antes de pasar al siguiente. */
const INTERVAL_MS = 9000;

/**
 * Alterna los banners activos de la portada (cada uno con su diseño: clásico, sabores
 * o wave). Todos se apilan en la misma celda de la rejilla, así que el bloque mide lo
 * que el más alto y no salta al cambiar. Solo el visible es interactivo: el resto va
 * con `inert` para que ni el teclado ni los lectores de pantalla entren en él.
 *
 * Pasa solo cada 9 s y se para mientras el ratón o el foco están dentro. Con
 * «reducir movimiento» no avanza solo y el cambio es instantáneo; los indicadores de
 * arriba permiten elegir banner siempre.
 */
export function BannerRotator({slides, labels}: {slides: ReactNode[]; labels: {region: string; slide: string}}) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [reduced, setReduced] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const total = slides.length;

    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setReduced(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (paused || reduced || total < 2) return;
        const id = window.setTimeout(() => setIndex(i => (i + 1) % total), INTERVAL_MS);
        return () => window.clearTimeout(id);
    }, [index, paused, reduced, total]);

    const pauseIfInside = useCallback((related: EventTarget | null) => {
        setPaused(!!(related && rootRef.current?.contains(related as Node)));
    }, []);

    return (
        <section
            ref={rootRef}
            aria-roledescription="carousel"
            aria-label={labels.region}
            className="relative grid"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={e => pauseIfInside(e.relatedTarget)}
        >
            {slides.map((slide, i) => {
                const active = i === index;
                return (
                    <div
                        key={i}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={labels.slide.replace('{n}', String(i + 1)).replace('{total}', String(total))}
                        aria-hidden={!active}
                        inert={!active}
                        className={`[grid-area:1/1] ${reduced ? '' : 'transition-opacity duration-700 ease-out'} ${active ? 'z-[1] opacity-100' : 'pointer-events-none opacity-0'}`}
                    >
                        {slide}
                    </div>
                );
            })}

            <div className="absolute left-1/2 top-4 z-[2] flex -translate-x-1/2 gap-2 rounded-full bg-black/30 px-3 backdrop-blur-sm md:top-6">
                {slides.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={labels.slide.replace('{n}', String(i + 1)).replace('{total}', String(total))}
                        aria-current={i === index}
                        className="group flex h-6 items-center"
                    >
                        <span className={`block h-1 overflow-hidden rounded-full bg-white/35 transition-[width] duration-300 ${i === index ? 'w-10' : 'w-5 group-hover:bg-white/60'}`}>
                            {i === index && !reduced && !paused && (
                                <span key={index} className="block h-full origin-left bg-white" style={{animation: `bar-fill ${INTERVAL_MS}ms linear forwards`}} />
                            )}
                            {i === index && (reduced || paused) && <span className="block h-full bg-white" />}
                        </span>
                    </button>
                ))}
            </div>
        </section>
    );
}
