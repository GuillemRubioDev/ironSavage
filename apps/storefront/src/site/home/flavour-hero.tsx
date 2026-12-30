'use client';

/**
 * Banner de portada con el diseño «Sabores» (Marketing → Banners de portada): un
 * carrusel con los sabores de un producto. Cada sabor inunda la pantalla con su color,
 * pone su nombre enorme detrás del bote y cambia con un barrido de panel. Inspirado en
 * el diseño «Smoothie Slider» de MotionSites. Los datos salen de Vendure
 * (banner-flavours.ts); aquí solo está la presentación.
 */

import {useCallback, useEffect, useRef, useState} from 'react';
import type {CSSProperties} from 'react';
import {Link} from '@/platform/i18n/navigation';
import {Price} from '@/features/pricing/price';
import type {HeroFlavour} from '@/site/home/banner-flavours';

export interface FlavourHeroProps {
    productName: string;
    title: string;
    subtitle: string | null;
    cta: string;
    href: string;
    priceFrom: number | null;
    currencyCode: string;
    flavours: HeroFlavour[];
    labels: {previous: string; next: string; from: string; carousel: string};
}

const AUTO_MS = 4500;
const WIPE_MS = 900;

export function FlavourHero({productName, title, subtitle, cta, href, priceFrom, currencyCode, flavours, labels}: FlavourHeroProps) {
    const count = flavours.length;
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

    const f = flavours[index] ?? flavours[0];

    return (
        <section
            className="relative isolate overflow-hidden"
            style={{height: 'clamp(620px, calc(100svh - 96px), 900px)', background: f.color, transition: `background ${WIPE_MS}ms`}}
            aria-roledescription={labels.carousel}
            aria-label={productName}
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
            {flavours.map((fl, i) => (
                <Slide key={fl.name} flavour={fl} state={i === index ? 'in' : i === prev ? 'out' : 'hidden'} dir={dir} />
            ))}

            {/* Texto fijo encima de los sabores. El relleno inferior deja sitio a la fila de categorías, que se superpone. */}
            <div className="pointer-events-none absolute inset-0 z-20">
                <div className="container mx-auto flex h-full flex-col justify-between px-4 pb-32 pt-8 md:pb-40 md:pt-12" style={{color: f.ink, transition: `color ${WIPE_MS}ms`}}>
                    <div className="max-w-[24rem]">
                        <p className="text-xs font-semibold uppercase tracking-[0.25em] opacity-80">{productName}</p>
                        <h1 className="mt-3 font-display text-3xl font-extrabold uppercase italic leading-[0.9] md:text-6xl">{title}</h1>
                        {subtitle && <p className="mt-3 text-sm leading-relaxed opacity-85 md:mt-4 md:text-base">{subtitle}</p>}
                    </div>

                    <div className="pointer-events-auto flex items-end justify-between gap-6">
                        <div>
                            <p className="font-display text-2xl font-extrabold uppercase italic md:text-3xl">{f.name}</p>
                            {priceFrom !== null && (
                                <p className="text-sm opacity-80">
                                    {labels.from} <Price value={priceFrom} currencyCode={currencyCode} />
                                </p>
                            )}
                        </div>
                        <Link
                            href={href}
                            className="rounded-md bg-primary-solid px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
                        >
                            {cta}
                        </Link>
                    </div>
                </div>
            </div>

            {count > 1 && (
                <div className="absolute inset-x-0 bottom-26 z-30 flex items-center justify-center gap-2 md:bottom-31">
                    <button type="button" aria-label={labels.previous} onClick={() => go(index - 1, -1)} className="grid size-9 place-items-center rounded-full bg-black/20 text-white backdrop-blur transition hover:bg-black/40">‹</button>
                    {flavours.map((fl, i) => (
                        <button
                            key={fl.name}
                            type="button"
                            aria-label={fl.name}
                            aria-current={i === index}
                            onClick={() => go(i, i > index ? 1 : -1)}
                            className="h-2 rounded-full bg-white/50 transition-all hover:bg-white/80"
                            style={{width: i === index ? 28 : 8, background: i === index ? '#fff' : undefined}}
                        />
                    ))}
                    <button type="button" aria-label={labels.next} onClick={() => go(index + 1, 1)} className="grid size-9 place-items-center rounded-full bg-black/20 text-white backdrop-blur transition hover:bg-black/40">›</button>
                </div>
            )}
        </section>
    );
}

function Slide({flavour, state, dir}: {flavour: HeroFlavour; state: 'in' | 'out' | 'hidden'; dir: 1 | -1}) {
    if (state === 'hidden') return null;
    const entering = state === 'in';
    // Barrido de panel: el sabor que entra se descubre desde un lado; el que sale se va hacia el otro.
    const style: CSSProperties = {
        background: flavour.color,
        animation: entering ? `fh-wipe-in ${WIPE_MS}ms cubic-bezier(.7,0,.2,1) both` : undefined,
        zIndex: entering ? 2 : 1,
        ['--fh-from' as string]: dir === 1 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
    };
    const shift = entering ? `fh-drift-in-${dir === 1 ? 'r' : 'l'}` : `fh-drift-out-${dir === 1 ? 'l' : 'r'}`;
    return (
        <div className="absolute inset-0" style={style} aria-hidden={!entering}>
            <div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center font-display font-extrabold uppercase italic leading-none"
                style={{fontSize: 'clamp(90px, 21vw, 360px)', color: flavour.wordColor, animation: `${shift} ${WIPE_MS + 200}ms cubic-bezier(.2,.7,.2,1) both`, ['--d' as string]: '22vw'}}
            >
                {flavour.word}
            </div>
            <div className="absolute left-1/2 top-[76%] h-[3%] w-[30%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-md md:w-[18%]" />
            <img
                src={flavour.imageUrl}
                alt={flavour.name}
                className="absolute left-1/2 top-[57%] h-[40%] max-h-155 w-auto -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)] md:top-[44%] md:h-[64%]"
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
