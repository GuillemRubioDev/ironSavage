import { Order, RequestContext, VendureEvent } from '@vendure/core';

/**
 * El pedido está cobrado pero su factura (o el PDF) no se ha podido generar. Permite
 * confirmar la compra al cliente sin la factura, en vez de dejarlo sin ningún email.
 */
export class InvoiceGenerationFailedEvent extends VendureEvent {
    constructor(
        public ctx: RequestContext,
        public order: Order,
    ) {
        super();
    }
}
