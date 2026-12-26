import assert from 'node:assert/strict';
import { test } from 'node:test';

import { paymentPageParameters, redsysLanguageCode, redsysSafeText } from './redsys-payment-page';

test('el idioma de la tienda se traduce al código de Redsys; por defecto, español', () => {
    assert.equal(redsysLanguageCode('es'), '001');
    assert.equal(redsysLanguageCode('en'), '002');
    assert.equal(redsysLanguageCode('en-GB'), '002');
    assert.equal(redsysLanguageCode(undefined), '001');
    assert.equal(redsysLanguageCode('xx'), '001');
});

test('el texto queda sin tildes ni caracteres raros y recortado a la longitud del campo', () => {
    assert.equal(redsysSafeText('  José Peña Muñoz  ', 60), 'Jose Pena Munoz');
    assert.equal(redsysSafeText('Ana 😀 <b>López</b>', 60), 'Ana b Lopez /b');
    assert.equal(redsysSafeText('Iron Savage Suplementos Deportivos', 25), 'Iron Savage Suplementos D');
});

test('la pantalla de pago lleva nombre, pedido, idioma y titular', () => {
    assert.deepEqual(
        paymentPageParameters({ merchantName: 'Iron Savage', orderCode: 'ABC123', languageCode: 'es', holderName: 'José Peña' }),
        {
            DS_MERCHANT_MERCHANTNAME: 'Iron Savage',
            DS_MERCHANT_PRODUCTDESCRIPTION: 'Pedido ABC123',
            DS_MERCHANT_CONSUMERLANGUAGE: '001',
            DS_MERCHANT_TITULAR: 'Jose Pena',
        },
    );
    const en = paymentPageParameters({ merchantName: 'Iron Savage', orderCode: 'ABC123', languageCode: 'en' });
    assert.equal(en.DS_MERCHANT_PRODUCTDESCRIPTION, 'Order ABC123');
    assert.equal(en.DS_MERCHANT_CONSUMERLANGUAGE, '002');
    assert.equal('DS_MERCHANT_TITULAR' in en, false);
});
