'use client';

import {useState} from 'react';
import {MapPin} from 'lucide-react';
import {Button} from '@/components/ui/button';

/**
 * Mapa de Google Maps que solo se carga al pulsar el botón. Así la tienda no pide nada
 * a Google (ni Google deja cookies) hasta que el cliente decide verlo, y la página
 * pesa menos. Patrón «click to load», habitual para contenido de terceros con el RGPD.
 * El origen del iframe está permitido en frame-src de la CSP (proxy.ts).
 */
export function StoreMap({embedUrl, title, loadLabel, notice}: {embedUrl: string; title: string; loadLabel: string; notice: string}) {
    const [loaded, setLoaded] = useState(false);

    return (
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted md:aspect-[16/10]">
            {loaded ? (
                <iframe
                    src={embedUrl}
                    title={title}
                    className="absolute inset-0 size-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                />
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[radial-gradient(circle_at_center,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_70%)] p-6 text-center">
                    <span className="flex size-14 items-center justify-center rounded-full bg-primary-solid text-white shadow-lg">
                        <MapPin className="size-7" aria-hidden />
                    </span>
                    <Button type="button" onClick={() => setLoaded(true)}>{loadLabel}</Button>
                    <p className="max-w-sm text-xs text-muted-foreground">{notice}</p>
                </div>
            )}
        </div>
    );
}
