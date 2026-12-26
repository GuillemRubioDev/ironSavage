/**
 * Datos que personalizan la pantalla de pago de Redsys (la página donde el cliente
 * escribe la tarjeta). Van dentro de Ds_MerchantParameters con cada pago, así que
 * funcionan igual con el TPV de pruebas que con el real.
 *
 * El logo y los colores de esa pantalla NO se envían así: se configuran en la ficha
 * del comercio en Redsys, ligada al número de comercio real que da el banco.
 */

/** Códigos de idioma de Redsys (Ds_Merchant_ConsumerLanguage). */
const REDSYS_LANGUAGE_CODES: Record<string, string> = {
    es: '001',
    en: '002',
    ca: '003',
    fr: '004',
    de: '005',
    nl: '006',
    it: '007',
    sv: '008',
    pt: '009',
    pl: '011',
    gl: '012',
    eu: '013',
};

/** Español si el idioma no viene o Redsys no lo tiene. */
export function redsysLanguageCode(languageCode: string | undefined): string {
    const base = (languageCode ?? '').toLowerCase().split(/[-_]/)[0];
    return REDSYS_LANGUAGE_CODES[base] ?? REDSYS_LANGUAGE_CODES.es;
}

/**
 * Deja el texto en caracteres que Redsys acepta sin problemas en todos sus campos:
 * quita tildes («Peña» → «Pena») y cambia por espacios todo lo que no sea letra,
 * número o puntuación básica. Después recorta a la longitud máxima del campo.
 */
export function redsysSafeText(text: string, maxLength: number): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9 .,\-/&'()#]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLength)
        .trim();
}

export interface PaymentPageInput {
    merchantName: string;
    orderCode: string;
    /** Idioma de la tienda en el que está comprando el cliente (es, en…). */
    languageCode?: string;
    /** Nombre del cliente, si se conoce; Redsys lo muestra como titular. */
    holderName?: string;
}

/** Longitudes máximas de Redsys para cada campo. */
const MAX_MERCHANT_NAME = 25;
const MAX_PRODUCT_DESCRIPTION = 125;
const MAX_HOLDER = 60;

export function paymentPageParameters(input: PaymentPageInput): Record<string, string> {
    const language = redsysLanguageCode(input.languageCode);
    const description = language === REDSYS_LANGUAGE_CODES.es ? `Pedido ${input.orderCode}` : `Order ${input.orderCode}`;

    const params: Record<string, string> = {
        DS_MERCHANT_MERCHANTNAME: redsysSafeText(input.merchantName, MAX_MERCHANT_NAME),
        DS_MERCHANT_PRODUCTDESCRIPTION: redsysSafeText(description, MAX_PRODUCT_DESCRIPTION),
        DS_MERCHANT_CONSUMERLANGUAGE: language,
    };
    const holder = input.holderName ? redsysSafeText(input.holderName, MAX_HOLDER) : '';
    if (holder) {
        params.DS_MERCHANT_TITULAR = holder;
    }
    return params;
}
