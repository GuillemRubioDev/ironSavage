import { promises as fs } from 'fs';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import {
    AccountRegistrationEvent,
    AccountVerifiedEvent,
    CustomerService,
    EventBus,
    Logger,
    Order,
    OrderService,
    OrderStateTransitionEvent,
    PasswordResetEvent,
    TransactionalConnection,
} from '@vendure/core';
import { AlreadyRegisteredEvent } from '../customer-accounts/already-registered.event';
import { userHasPassword } from '../customer-accounts/user-has-password';
import { InvoiceGeneratedEvent, InvoiceGenerationFailedEvent, InvoiceResendRequestedEvent } from '../invoicing/invoicing.plugin';

import { loggerCtx } from './constants';
import { getEmailConfig } from './email-config';
import { EmailService } from './email.service';
import type { EmailJob, OrderSummaryData } from './types';

function formatMoney(cents: number, currencyCode: string): string {
    return `${(cents / 100).toFixed(2)} ${currencyCode}`;
}

/**
 * Conecta los eventos de Vendure directamente con EmailService: es el único sitio del
 * plugin que sabe qué evento corresponde a qué email. Cada handler está protegido
 * para que nada de lo que haga pueda lanzar errores al EventBus: cuando se ejecutan,
 * la transacción que los provocó ya está confirmada (`eventBus.ofType()` solo entrega
 * después del commit), así que un fallo aquí nunca puede hacer fallar un pedido, un
 * registro o una petición de restablecimiento; solo puede fallar el *aviso*, y por
 * eso todo camino queda en el log.
 */
@Injectable()
export class TransactionalEmailSubscriber implements OnApplicationBootstrap {
    constructor(
        private eventBus: EventBus,
        private emailService: EmailService,
        private orderService: OrderService,
        private customerService: CustomerService,
        private connection: TransactionalConnection,
    ) {}

    onApplicationBootstrap(): void {
        this.eventBus.ofType(AccountRegistrationEvent).subscribe(event => this.guard('email-verification', () => this.onAccountRegistration(event)));
        this.eventBus.ofType(AlreadyRegisteredEvent).subscribe(event => this.guard('already-registered', () => this.onAlreadyRegistered(event)));
        this.eventBus.ofType(AccountVerifiedEvent).subscribe(event => this.guard('registration-confirmation', () => this.onAccountVerified(event)));
        this.eventBus.ofType(PasswordResetEvent).subscribe(event => this.guard('password-reset', () => this.onPasswordReset(event)));
        this.eventBus.ofType(OrderStateTransitionEvent).subscribe(event => this.guard('order-cancelled', () => this.onOrderStateTransition(event)));
        this.eventBus.ofType(InvoiceGeneratedEvent).subscribe(event => this.guard('order-confirmed', () => this.onInvoiceGenerated(event)));
        this.eventBus.ofType(InvoiceGenerationFailedEvent).subscribe(event => this.guard('order-confirmed', () => this.onInvoiceGenerationFailed(event)));
        this.eventBus.ofType(InvoiceResendRequestedEvent).subscribe(event => this.guard('invoice-resend', () => this.onInvoiceResendRequested(event)));
    }

    private async guard(label: string, work: () => Promise<void>): Promise<void> {
        try {
            await work();
        } catch (err) {
            const error = err instanceof Error ? err.message : String(err);
            Logger.error(`Unhandled error while processing "${label}" email trigger: ${error}`, loggerCtx);
        }
    }

    private async onAccountRegistration(event: AccountRegistrationEvent): Promise<void> {
        const identifier = event.user.getNativeAuthenticationMethod().identifier;
        const verificationToken = event.user.getNativeAuthenticationMethod().verificationToken;
        if (!identifier || !verificationToken) {
            return;
        }
        const customer = await this.customerService.findOneByUserId(event.ctx, event.user.id);
        const config = getEmailConfig();
        const job: EmailJob = {
            type: 'email-verification',
            to: identifier,
            data: {
                customerName: customer?.firstName || identifier,
                verificationUrl: `${config.storefrontUrl}/verify?token=${encodeURIComponent(verificationToken)}`,
                // Las cuentas creadas sin contraseña la eligen desde este mismo enlace.
                needsPassword: !(await userHasPassword(this.connection, event.ctx, event.user.id)),
            },
        };
        await this.emailService.sendTemplate(event.ctx, job);
    }

    private async onAlreadyRegistered(event: AlreadyRegisteredEvent): Promise<void> {
        // El nombre sale de la cuenta, no del formulario: cualquiera puede escribir ahí lo que quiera.
        const customer = await this.customerService.findOneByUserId(event.ctx, event.user.id);
        const job: EmailJob = {
            type: 'already-registered',
            to: event.user.identifier,
            data: { customerName: customer?.firstName || event.user.identifier },
        };
        await this.emailService.sendTemplate(event.ctx, job);
    }

    private async onAccountVerified(event: AccountVerifiedEvent): Promise<void> {
        const job: EmailJob = {
            type: 'registration-confirmation',
            to: event.customer.emailAddress,
            data: { customerName: event.customer.firstName || event.customer.emailAddress },
        };
        await this.emailService.sendTemplate(event.ctx, job);
    }

    private async onPasswordReset(event: PasswordResetEvent): Promise<void> {
        const identifier = event.user.getNativeAuthenticationMethod().identifier;
        const resetToken = event.user.getNativeAuthenticationMethod().passwordResetToken;
        if (!identifier || !resetToken) {
            return;
        }
        const customer = await this.customerService.findOneByUserId(event.ctx, event.user.id);
        const config = getEmailConfig();
        const job: EmailJob = {
            type: 'password-reset',
            to: identifier,
            data: {
                customerName: customer?.firstName || identifier,
                resetUrl: `${config.storefrontUrl}/reset-password?token=${encodeURIComponent(resetToken)}`,
                isSetup: !(await userHasPassword(this.connection, event.ctx, event.user.id)),
            },
        };
        await this.emailService.sendTemplate(event.ctx, job);
    }

    private async onOrderStateTransition(event: OrderStateTransitionEvent): Promise<void> {
        // La compra se confirma con la factura (onInvoiceGenerated), no aquí.
        if (event.toState !== 'Cancelled') {
            return;
        }
        const order = await this.orderService.findOne(event.ctx, event.order.id, ['lines.productVariant', 'customer']);
        // Sin orderPlacedAt el pedido nunca se pagó: al cliente no se le confirmó nada,
        // así que tampoco hay nada que avisarle.
        if (!order || !order.customer || !order.orderPlacedAt) {
            return;
        }
        const job: EmailJob = {
            type: 'order-cancelled',
            to: order.customer.emailAddress,
            orderId: String(order.id),
            data: { order: this.buildOrderSummary(order) },
        };
        await this.emailService.sendTemplate(event.ctx, job);
    }

    /** Confirma el pedido sin factura: está cobrado y el cliente tiene que saberlo. */
    private async onInvoiceGenerationFailed(event: InvoiceGenerationFailedEvent): Promise<void> {
        const order = await this.orderService.findOne(event.ctx, event.order.id, ['lines.productVariant', 'customer']);
        if (!order || !order.customer) {
            return;
        }
        await this.emailService.sendTemplate(event.ctx, {
            type: 'order-confirmed',
            to: order.customer.emailAddress,
            orderId: String(order.id),
            data: { order: this.buildOrderSummary(order) },
        });
    }

    private async onInvoiceGenerated(event: InvoiceGeneratedEvent): Promise<void> {
        if (!event.invoice.customerSnapshot.emailAddress) {
            return;
        }
        if (event.invoice.type === 'RECTIFYING') {
            await this.sendCreditNoteEmail(event);
            return;
        }
        // Si el pedido ya se confirmó sin factura, ahora solo falta enviársela.
        const alreadyConfirmed = await this.emailService.wasSentForOrder(event.ctx, 'order-confirmed', String(event.invoice.orderId));
        await this.sendInvoiceEmail(
            event.ctx,
            event.invoice,
            event.lines,
            event.pdfPath,
            event.invoice.customerSnapshot.emailAddress,
            alreadyConfirmed ? 'invoice-available' : 'order-confirmed',
        );
    }

    /**
     * El mismo email que onInvoiceGenerated(), pero a la dirección que escribió el
     * administrador; ver InvoiceResendRequestedEvent. Usa el tipo propio
     * 'invoice-resend' y se salta por completo la deduplicación por pedido: es una
     * acción deliberada y repetible (puede reenviarse a varias direcciones), no un
     * reintento del envío automático original.
     */
    private async onInvoiceResendRequested(event: InvoiceResendRequestedEvent): Promise<void> {
        await this.sendInvoiceEmail(event.ctx, event.invoice, event.lines, event.pdfPath, event.toEmail, 'invoice-resend');
    }

    private async sendCreditNoteEmail(event: InvoiceGeneratedEvent): Promise<void> {
        const { invoice, lines } = event;
        const invoiceNumber = `${invoice.series}-${String(invoice.number).padStart(6, '0')}`;
        const pdfBuffer = await fs.readFile(event.pdfPath);
        const order: OrderSummaryData = {
            code: invoice.orderCode,
            customerName: `${invoice.customerSnapshot.firstName} ${invoice.customerSnapshot.lastName}`.trim() || invoice.customerSnapshot.emailAddress,
            lines: lines.map(l => ({ name: l.productName, quantity: l.quantity, linePrice: formatMoney(l.lineTotal, invoice.currencyCode) })),
            // Se muestra como importe reembolsado, en positivo, como lo entiende el cliente.
            total: formatMoney(Math.abs(invoice.total), invoice.currencyCode),
            currencyCode: invoice.currencyCode,
        };
        await this.emailService.sendTemplate(event.ctx, {
            type: 'credit-note-available',
            to: invoice.customerSnapshot.emailAddress,
            data: { order, invoiceNumber, rectifiedInvoiceNumber: invoice.rectifiedInvoiceNumber ?? '' },
            attachments: [{ filename: `Factura-rectificativa-${invoiceNumber}.pdf`, content: pdfBuffer, contentType: 'application/pdf' }],
        });
    }

    private async sendInvoiceEmail(
        ctx: InvoiceGeneratedEvent['ctx'],
        invoice: InvoiceGeneratedEvent['invoice'],
        lines: InvoiceGeneratedEvent['lines'],
        pdfPath: string,
        toEmail: string,
        type: 'order-confirmed' | 'invoice-available' | 'invoice-resend',
    ): Promise<void> {
        const pdfBuffer = await fs.readFile(pdfPath).catch(err => {
            // La confirmación de una compra pagada sale aunque falte el PDF; los demás
            // emails de factura no tienen sentido sin él.
            if (type !== 'order-confirmed') {
                throw err;
            }
            Logger.error(`Could not read the invoice PDF for order ${invoice.orderCode}: ${err}`, loggerCtx);
            return undefined;
        });
        const invoiceNumber = `${invoice.series}-${String(invoice.number).padStart(6, '0')}`;

        const order: OrderSummaryData = {
            code: invoice.orderCode,
            customerName: `${invoice.customerSnapshot.firstName} ${invoice.customerSnapshot.lastName}`.trim() || invoice.customerSnapshot.emailAddress,
            lines: lines.map(l => ({
                name: l.productName,
                quantity: l.quantity,
                linePrice: formatMoney(l.lineTotal, invoice.currencyCode),
            })),
            total: formatMoney(invoice.total, invoice.currencyCode),
            currencyCode: invoice.currencyCode,
        };

        const orderId = String(invoice.orderId);
        if (!pdfBuffer) {
            await this.emailService.sendTemplate(ctx, { type: 'order-confirmed', to: toEmail, orderId, data: { order } });
            return;
        }
        const job: EmailJob = {
            type,
            to: toEmail,
            orderId,
            data: { order, invoiceNumber },
            attachments: [{ filename: `Factura-${invoiceNumber}.pdf`, content: pdfBuffer, contentType: 'application/pdf' }],
        };
        await this.emailService.sendTemplate(ctx, job, { skipDedupCheck: type === 'invoice-resend' });
    }

    private buildOrderSummary(order: Order): OrderSummaryData {
        return {
            code: order.code,
            customerName: `${order.customer?.firstName ?? ''} ${order.customer?.lastName ?? ''}`.trim() || order.customer!.emailAddress,
            lines: order.lines.map(line => ({
                name: line.productVariant.name,
                quantity: line.quantity,
                linePrice: formatMoney(line.linePriceWithTax, order.currencyCode),
            })),
            total: formatMoney(order.totalWithTax, order.currencyCode),
            currencyCode: order.currencyCode,
        };
    }
}
