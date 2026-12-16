import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const nodemailer = require('nodemailer');
const { createEmailProvider } = require('./providers');
const { LOGO_DATA_URI } = require('./templates/logo-asset');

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

test('el logo viaja como imagen adjunta (cid), porque Gmail no muestra las data URI', async () => {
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
        const pdf = { filename: 'Factura.pdf', content: Buffer.from('%PDF'), contentType: 'application/pdf' };
        await provider.send({
            to: 'cliente@example.com',
            subject: 'Hola',
            html: `<img src="${LOGO_DATA_URI}"><p>Hola</p>`,
            attachments: [pdf],
        });

        const [mail] = sent;
        assert.doesNotMatch(mail.html, /data:image/);
        const cid = /src="cid:([^"]+)"/.exec(mail.html)?.[1];
        assert.equal(mail.attachments.length, 2);
        assert.equal(mail.attachments[0].filename, 'Factura.pdf');
        const logo = mail.attachments[1];
        assert.equal(logo.cid, cid);
        assert.equal(logo.contentDisposition, 'inline');
        // Firma PNG: el contenido es la imagen ya decodificada, no el texto en base64.
        assert.equal(logo.content.subarray(1, 4).toString(), 'PNG');
    } finally {
        transport.mock.restore();
    }
});
