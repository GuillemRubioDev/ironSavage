import nodemailer, { Transporter } from 'nodemailer';
import { Logger } from '@vendure/core';

import { loggerCtx } from '../constants';
import { LOGO_DATA_URI } from '../templates/logo-asset';
import type { EmailConfig, EmailMessage, EmailProvider, EmailSendResult } from '../types';

const LOGO_CID = 'logo@iron-savage';

/**
 * El logo de la plantilla es una data URI y Gmail (entre otros) no las muestra: al
 * enviar se sustituye por una imagen adjunta en el propio email y referenciada por
 * `cid`, que sí se ve y no depende de ninguna URL pública.
 */
const LOGO_ATTACHMENT = {
    filename: 'logo.png',
    content: Buffer.from(LOGO_DATA_URI.slice(LOGO_DATA_URI.indexOf(',') + 1), 'base64'),
    contentType: 'image/png',
    contentDisposition: 'inline' as const,
    cid: LOGO_CID,
};

/**
 * Envío real por SMTP. Genérico a propósito (sin SDK de ningún proveedor) para que
 * cambiar a cualquier servicio de email transaccional (SES, Sendgrid, el relay SMTP
 * de Resend, el servidor de correo de la empresa...) sea un cambio de configuración y
 * no de código: todos hablan SMTP.
 */
export class SmtpEmailProvider implements EmailProvider {
    private transporter: Transporter;

    constructor(
        smtp: NonNullable<EmailConfig['smtp']>,
        private fromAddress: string,
    ) {
        this.transporter = nodemailer.createTransport({
            host: smtp.host,
            port: smtp.port,
            secure: smtp.secure,
            auth: smtp.user && smtp.password ? { user: smtp.user, pass: smtp.password } : undefined,
        });
    }

    async send(message: EmailMessage): Promise<EmailSendResult> {
        try {
            const hasLogo = message.html.includes(LOGO_DATA_URI);
            const attachments = (message.attachments ?? []).map(a => ({
                filename: a.filename,
                content: a.content,
                contentType: a.contentType,
            }));
            await this.transporter.sendMail({
                from: this.fromAddress,
                to: message.to,
                subject: message.subject,
                html: message.html.replace(LOGO_DATA_URI, `cid:${LOGO_CID}`),
                text: message.text,
                replyTo: message.replyTo,
                attachments: hasLogo ? [...attachments, LOGO_ATTACHMENT] : attachments,
            });
            return { success: true };
        } catch (err) {
            // Un proveedor nunca lanza errores: un fallo de envío nunca debe llegar a lo que
            // provocó el email (una transición de pedido, un registro).
            const error = err instanceof Error ? err.message : String(err);
            Logger.error(`SmtpEmailProvider failed to send to ${message.to}: ${error}`, loggerCtx);
            return { success: false, error };
        }
    }
}
