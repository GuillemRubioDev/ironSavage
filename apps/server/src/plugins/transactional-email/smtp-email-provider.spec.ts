import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const nodemailer = require('nodemailer');
const { createEmailProvider } = require('./providers');

test('el envío por SMTP lleva el remitente configurado en EMAIL_FROM', async () => {
    const sent: any[] = [];
    const transport = mock.method(nodemailer, 'createTransport', () => ({
        sendMail: async (mail: any) => {
            sent.push(mail);
        },
    }));
    try {
        const provider = createEmailProvider({
            provider: 'smtp',
            fromAddress: 'Iron Savage <tienda@example.com>',
            smtp: { host: 'smtp.example.com', port: 587, secure: false, user: 'tienda@example.com', password: 'x' },
        });
        const result = await provider.send({ to: 'cliente@example.com', subject: 'Hola', html: '<p>Hola</p>' });

        assert.equal(result.success, true);
        assert.equal(sent.length, 1);
        // Sin `from`, nodemailer envía el mensaje sin remitente y los servidores lo rechazan.
        assert.equal(sent[0].from, 'Iron Savage <tienda@example.com>');
    } finally {
        transport.mock.restore();
    }
});
