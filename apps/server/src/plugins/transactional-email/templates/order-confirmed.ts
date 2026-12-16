import type { EmailConfig, OrderSummaryData, RenderedEmail } from '../types';
import { escapeHtml, renderEyebrow, renderLayout } from './layout';
import { renderOrderLinesTable } from './order-lines-table';

/**
 * El único email automático de una compra: pedido, pago y factura juntos, ya cobrado.
 * Sin `invoiceNumber` la factura no se ha podido adjuntar; el email sale igualmente
 * porque quien ha pagado no puede quedarse sin confirmación.
 */
export function renderOrderConfirmed(
    config: EmailConfig,
    data: { order: OrderSummaryData; invoiceNumber?: string },
): RenderedEmail {
    const { order, invoiceNumber } = data;
    const invoiceHtml = invoiceNumber
        ? `<p>Te adjuntamos la factura <strong>${escapeHtml(invoiceNumber)}</strong> en PDF. También puedes descargarla cuando quieras desde tu cuenta.</p>`
        : `<p>La factura todavía no está lista. Podrás descargarla desde tu cuenta, en el detalle del pedido; si no la encuentras, escríbenos y te la enviamos.</p>`;
    const bodyHtml = `
${renderEyebrow('Pedido confirmado')}
<p>Hola ${escapeHtml(order.customerName)},</p>
<p>Hemos recibido el pago de tu pedido <strong>#${escapeHtml(order.code)}</strong>. ¡Gracias por tu compra!</p>
${renderOrderLinesTable(order)}
${invoiceHtml}
<p>Prepararemos tu pedido para el envío en breve.</p>`;
    return {
        subject: `Pedido confirmado — #${order.code}`,
        html: renderLayout({ config, preheader: `Hemos recibido el pago de tu pedido #${order.code}`, bodyHtml }),
    };
}
