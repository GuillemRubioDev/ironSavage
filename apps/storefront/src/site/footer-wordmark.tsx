'use client';

import {useEffect, useRef} from 'react';
import type {CSSProperties} from 'react';

/**
 * «IRON SAVAGE» gigante al final del footer, hecho de puntos grises que se
 * encienden en rojo alrededor del cursor (o del dedo en el móvil).
 *
 * - Son dos capas con el mismo texto: la de abajo con puntos grises y la de arriba
 *   con puntos rojos, que solo se ve dentro de un círculo (máscara) cuyo centro
 *   son las variables CSS --x / --y. El componente solo actualiza esas dos
 *   variables: el dibujo lo hace el navegador con CSS, sin librerías.
 * - Cuando el footer entra en pantalla por primera vez, el círculo cruza la marca
 *   una vez de izquierda a derecha (la «ola»), para que en el móvil se vea el
 *   efecto sin tocar. Con «reducir movimiento» activado no hay ola.
 * - Es decoración: aria-hidden para que los lectores de pantalla lo ignoren.
 */
export function FooterWordmark({text}: {text: string}) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        let frame = 0;
        const setSpot = (x: number, y: number) => {
            el.style.setProperty('--x', `${x}px`);
            el.style.setProperty('--y', `${y}px`);
        };
        const hide = () => setSpot(-9999, -9999);
        const onPointer = (e: PointerEvent) => {
            cancelAnimationFrame(frame);
            const r = el.getBoundingClientRect();
            setSpot(e.clientX - r.left, e.clientY - r.top);
        };

        el.addEventListener('pointermove', onPointer);
        el.addEventListener('pointerdown', onPointer);
        el.addEventListener('pointerleave', hide);

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let observer: IntersectionObserver | undefined;
        if (!reduceMotion && 'IntersectionObserver' in window) {
            observer = new IntersectionObserver(entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                observer?.disconnect();
                const start = performance.now();
                const duration = 1800;
                const step = (now: number) => {
                    const p = Math.min(1, (now - start) / duration);
                    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                    const r = el.getBoundingClientRect();
                    setSpot(-0.15 * r.width + eased * 1.3 * r.width, r.height * 0.45);
                    if (p < 1) frame = requestAnimationFrame(step);
                    else hide();
                };
                frame = requestAnimationFrame(step);
            }, {threshold: 0.6});
            observer.observe(el);
        }

        return () => {
            cancelAnimationFrame(frame);
            observer?.disconnect();
            el.removeEventListener('pointermove', onPointer);
            el.removeEventListener('pointerdown', onPointer);
            el.removeEventListener('pointerleave', hide);
        };
    }, []);

    // El tamaño de letra va en «cqw» (ancho del contenedor) para que la marca ocupe
    // siempre el ancho entero, del móvil al ordenador.
    const word: CSSProperties = {
        fontSize: '20cqw',
        lineHeight: 0.8,
        letterSpacing: '-0.02em',
        backgroundSize: 'max(3px, 0.55cqw) max(3px, 0.55cqw)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
    };
    const mask = 'radial-gradient(circle clamp(90px, 16cqw, 240px) at var(--x, -9999px) var(--y, -9999px), #000 0%, transparent 70%)';

    return (
        // El contenedor define el ancho de referencia (cqw); las unidades cqw se miden
        // respecto a un antepasado, por eso la altura va en el div de dentro.
        <div ref={ref} aria-hidden="true" className="select-none touch-pan-y" style={{containerType: 'inline-size'}}>
        <div className="relative overflow-hidden" style={{height: '15.5cqw'}}>
            <div
                className="absolute inset-x-0 top-[1cqw] whitespace-nowrap text-center font-display font-extrabold uppercase italic"
                style={{...word, backgroundImage: 'radial-gradient(circle, rgb(255 255 255 / 18%) 30%, transparent 36%)'}}
            >
                {text}
            </div>
            <div
                className="absolute inset-x-0 top-[1cqw] whitespace-nowrap text-center font-display font-extrabold uppercase italic"
                style={{
                    ...word,
                    backgroundImage: 'radial-gradient(circle, var(--primary) 34%, transparent 40%)',
                    WebkitMaskImage: mask,
                    maskImage: mask,
                }}
            >
                {text}
            </div>
        </div>
        </div>
    );
}
