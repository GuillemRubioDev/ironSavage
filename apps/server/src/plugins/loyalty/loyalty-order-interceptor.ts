import { Injector, Logger, Order, OrderInterceptor, RequestContext } from '@vendure/core';

import { loggerCtx } from './constants';
import { LOYALTY_SURCHARGE_SKU, LoyaltyService } from './loyalty.service';

/**
 * Anula el canje de puntos en cuanto cambian los productos del carrito (añadir,
 * cambiar la cantidad o quitar una línea) y devuelve los puntos al saldo.
 *
 * El descuento se calculó con los productos de ese momento: tope por pedido, que no
 * supere el importe de los productos y el reparto del IVA por tipos. Si los productos
 * cambian, ese cálculo deja de valer; por ejemplo, al vaciar el carrito quedaba un
 * pedido de total negativo con el descuento colgado y sin forma de quitarlo. El
 * cliente vuelve a aplicar los puntos con el carrito nuevo.
 *
 * Se ejecuta antes del cambio y dentro de la misma transacción. Además de borrar los
 * recargos en la base de datos (cancelRedemption), los quita del objeto `order` que
 * Vendure sigue usando, para que el recálculo posterior no los cuente.
 */
export class LoyaltyOrderInterceptor implements OrderInterceptor {
    private loyaltyService: LoyaltyService;

    init(injector: Injector): void {
        this.loyaltyService = injector.get(LoyaltyService);
    }

    willAddItemToOrder(ctx: RequestContext, order: Order): Promise<void> {
        return this.cancelRedemption(ctx, order);
    }

    willAdjustOrderLine(ctx: RequestContext, order: Order): Promise<void> {
        return this.cancelRedemption(ctx, order);
    }

    willRemoveItemFromOrder(ctx: RequestContext, order: Order): Promise<void> {
        return this.cancelRedemption(ctx, order);
    }

    private async cancelRedemption(ctx: RequestContext, order: Order): Promise<void> {
        if (!(order.surcharges ?? []).some(s => s.sku === LOYALTY_SURCHARGE_SKU)) {
            return;
        }
        const result = await this.loyaltyService.cancelRedemption(ctx, order);
        if (result.success) {
            order.surcharges = order.surcharges.filter(s => s.sku !== LOYALTY_SURCHARGE_SKU);
            Logger.verbose(`Canje anulado en el pedido ${order.code} por un cambio en el carrito`, loggerCtx);
        }
    }
}
