import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BannerInput, validateBannerInput } from './banners.service';

const base: BannerInput = {
    titleEs: 'Cuatro sabores',
    titleEn: 'Four flavours',
    ctaLabelEs: 'Elegir sabor',
    ctaLabelEn: 'Choose flavour',
    href: '/productos/iso-savage',
};

describe('validateBannerInput', () => {
    it('un banner clásico sin diseño indicado es válido', () => {
        assert.equal(validateBannerInput(base), null);
    });

    it('el diseño de sabores necesita un producto', () => {
        assert.match(validateBannerInput({ ...base, design: 'flavours' }) ?? '', /product/);
        assert.equal(validateBannerInput({ ...base, design: 'flavours', productId: '3' }), null);
    });

    it('el diseño wave no necesita producto ni cifras', () => {
        assert.equal(validateBannerInput({ ...base, design: 'wave' }), null);
    });

    it('rechaza un diseño que no existe', () => {
        assert.match(validateBannerInput({ ...base, design: 'parallax' as never }) ?? '', /Design must be one of/);
    });

    it('sigue exigiendo título, botón y destino', () => {
        assert.match(validateBannerInput({ ...base, titleEn: ' ' }) ?? '', /Title/);
        assert.match(validateBannerInput({ ...base, href: '' }) ?? '', /Destination/);
    });
});
