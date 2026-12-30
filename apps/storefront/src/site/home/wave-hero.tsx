'use client';

/**
 * Banner de portada con el diseño «Wave» (Marketing → Banners de portada): fondo negro,
 * titular enorme, una onda roja animada y hasta tres cifras. Inspirado en el diseño
 * «Agent Wave» de MotionSites. Con «reducir movimiento», la onda se dibuja quieta.
 */

import {useEffect, useRef} from 'react';
import {ArrowRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Link} from '@/platform/i18n/navigation';

export interface WaveHeroProps {
    title: string;
    subtitle: string | null;
    cta: string;
    href: string;
    stats: Array<{value: string; label: string}>;
}

export function WaveHero({title, subtitle, cta, href, stats}: WaveHeroProps) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const c = canvas.current;
        const ctx = c?.getContext('2d');
        if (!c || !ctx) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let raf = 0;
        const draw = (t: number) => {
            const dpr = window.devicePixelRatio || 1;
            const w = (c.width = c.clientWidth * dpr);
            const h = (c.height = c.clientHeight * dpr);
            ctx.clearRect(0, 0, w, h);
            for (let line = 0; line < 14; line++) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(231,0,11,${0.1 + line * 0.035})`;
                ctx.lineWidth = dpr;
                for (let x = 0; x <= w; x += 8) {
                    const y = h * 0.58 + Math.sin(x / (160 * dpr) + t / 900 + line * 0.35) * h * 0.11 * (1 + line / 10) + line * 6;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            if (!still) raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(raf);
    }, []);

    return (
        <section className="relative overflow-hidden bg-black text-white" style={{height: 'clamp(620px, calc(100svh - 96px), 900px)'}}>
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            <div className="container relative mx-auto flex h-full flex-col justify-center px-4 pb-32 md:pb-40">
                {subtitle && <p className="text-xs uppercase tracking-[0.3em] text-white/60">{subtitle}</p>}
                <h1 className="mt-4 max-w-5xl font-display text-[15vw] font-extrabold uppercase italic leading-[0.85] md:text-[9vw]">{title}</h1>
                <div className="mt-8 flex flex-wrap items-end gap-8">
                    {stats.length > 0 && (
                        <dl className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
                            {stats.map(s => (
                                <div key={s.value + s.label}>
                                    <dt className="sr-only">{s.label}</dt>
                                    <dd className="font-display text-4xl font-extrabold uppercase italic md:text-6xl">{s.value}</dd>
                                    <dd className="mt-1 text-xs text-white/60 md:text-sm">{s.label}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    <Button render={<Link href={href} />} nativeButton={false} size="xl">
                        {cta} <ArrowRight aria-hidden="true" />
                    </Button>
                </div>
            </div>
        </section>
    );
}
