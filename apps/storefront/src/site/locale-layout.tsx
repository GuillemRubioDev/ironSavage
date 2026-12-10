import type {Metadata, Viewport} from "next";
import {locale as rootLocale} from "next/root-params";
import {hasLocale, NextIntlClientProvider} from "next-intl";
import {Barlow_Condensed, Inter} from "next/font/google";
import {getMessages, getTranslations, setRequestLocale} from "next-intl/server";
import {notFound} from "next/navigation";
import {ViewTransition} from "react";
import {routing} from "@/platform/i18n/routing";
import {toOgLocale} from "@/platform/i18n/locale-utils";
import {getRouteLocale} from "@/platform/i18n/server";
import {Toaster} from "@/components/ui/sonner";
import {CartDrawerProvider} from "@/features/cart/cart-drawer";
import {TopBar} from '@/site/navigation/top-bar';
import {Navbar} from '@/site/navigation/navbar';
import {Footer} from "@/site/footer";
import {ThemeProvider} from "@/site/providers/theme-provider";
import {CookieConsentRoot} from "@/site/cookie-consent/cookie-consent-root";
import {EnvironmentBadge} from "@/site/app-shell/environment-badge";
import {AppFreshness} from "@/site/app-shell/app-freshness";
import {EntranceOnce} from "@/components/motion/entrance-once";
import {NoPinchZoom} from "@/site/app-shell/no-pinch-zoom";
import {DEFAULT_OG_IMAGES, SITE_NAME, SITE_URL} from "@/config/metadata";

// Inter: texto de interfaz, cuerpo y precios (con cifras tabulares).
const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
});

// Barlow Condensed cursiva: titulares, nombres de producto y cifras grandes de marca.
const barlowCondensed = Barlow_Condensed({
    variable: "--font-barlow-condensed",
    subsets: ["latin"],
    weight: ["700", "800", "900"],
    style: ["italic"],
});

export function generateStaticParams() {
    return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getRouteLocale();
    const ogLocale = toOgLocale(locale);
    const t = await getTranslations({locale, namespace: 'Common'});

    return {
        metadataBase: new URL(SITE_URL),
        title: {
            default: SITE_NAME,
            template: `%s | ${SITE_NAME}`,
        },
        description: t('siteDescription', {siteName: SITE_NAME}),
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            locale: ogLocale,
            images: DEFAULT_OG_IMAGES,
        },
        twitter: {
            card: "summary_large_image",
        },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                "max-video-preview": -1,
                "max-image-preview": "large",
                "max-snippet": -1,
            },
        },
        alternates: {
            languages: Object.fromEntries(
                routing.locales.map((l) => [l, `/${l}`])
            ),
        },
    };
}

// Sin zoom con dos dedos ni doble toque en el móvil, por decisión de diseño (el zoom
// accidental descolocaba la tienda). Chrome Android respeta maximumScale/userScalable;
// iOS Safari los ignora y lo bloquea NoPinchZoom (site/app-shell/no-pinch-zoom.tsx), y
// globals.css usa `touch-action: pan-x pan-y`. Incumple WCAG 1.4.4 para el gesto: queda
// declarado en la página de accesibilidad, con las alternativas (zoom de texto del
// navegador y "Forzar zoom" de Chrome, que anula esta configuración).
export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    // El rojo de la franja superior (--primary-solid en globals.css), en claro y en
    // oscuro: la barra de estado del móvil y la de la app instalada se funden con la
    // cabecera en vez de quedar en blanco. Va a la par con app/manifest.ts.
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#e7000b"},
        {media: "(prefers-color-scheme: dark)", color: "#db0014"},
    ],
};

export default async function LocaleLayout({children}: {children: React.ReactNode}) {
    const locale = await rootLocale();

    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }

    setRequestLocale(locale);
    const messages = await getMessages({locale});
    const tNav = await getTranslations({locale, namespace: 'Navigation'});

    return (
        // Las variables de fuente van en <html>: los tokens (--font-display, --font-sans…)
        // se definen en :root y solo se resuelven si la variable existe en ese mismo nivel.
        <html lang={locale} data-scroll-behavior="smooth" suppressHydrationWarning className={`${inter.variable} ${barlowCondensed.variable}`}>
            <body className="antialiased flex flex-col min-h-screen">
                <EnvironmentBadge />
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <ThemeProvider>
                        <CookieConsentRoot>
                        {/* Panel lateral del carrito: lo abren las tarjetas y la ficha al añadir. */}
                        <CartDrawerProvider>
                            {/* WCAG 2.4.1: primer elemento enfocable, visible solo con el foco;
                                quien usa teclado se salta la cabecera y los menús. */}
                            <a
                                href="#main-content"
                                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-lg focus:outline-2 focus:outline-primary"
                            >
                                {tNav('skipToContent')}
                            </a>
                            <TopBar />
                            <Navbar />
                            {/* Único desplazamiento centralizado para la cabecera fija
                                TopBar + Navbar: el contenido de cada página empieza aquí,
                                debajo de la cabecera, sin compensaciones por página. Ver
                                --header-offset en globals.css.
                                min-h-screen: el pie siempre empieza por debajo de la pantalla. Sin
                                ella, en escritorio un skeleton más bajo que la ventana subía el pie a
                                media pantalla durante la carga y luego saltaba abajo. */}
                            <main id="main-content" tabIndex={-1} className="flex-1 min-h-screen pt-[var(--header-offset)] print:min-h-0 print:pt-0 focus:outline-none">
                                {/* Fundido entre páginas en navegadores que lo soportan; ver ::view-transition en globals.css.
                                    Solo con el tipo de transición de los enlaces (PAGE_TRANSITION en
                                    platform/i18n/navigation): un Suspense que muestra su contenido o un
                                    router.refresh() no funden la página entera ni encadenan un fundido
                                    detrás de otro (cada uno retrasaba el siguiente cambio ~250 ms).
                                    El div es la única caja que se captura, siempre a todo el ancho: sin
                                    él se emparejaban los bloques de la página vieja con los de la nueva
                                    (p. ej. la banda de la lista con el contenedor centrado de la ficha)
                                    y la captura vieja se encogía y desplazaba hasta la caja nueva. */}
                                <ViewTransition update={{navegacion: 'pagina', default: 'none'}} default="none"><div>{children}</div></ViewTransition>
                            </main>
                            <Footer/>
                            <Toaster/>
                            <AppFreshness/>
                            <EntranceOnce/>
                            <NoPinchZoom/>
                        </CartDrawerProvider>
                        </CookieConsentRoot>
                    </ThemeProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
