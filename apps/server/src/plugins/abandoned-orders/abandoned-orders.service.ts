import { Injectable } from '@nestjs/common';
import { ID, Logger, Order, OrderService, Payment, RequestContext, TransactionalConnection } from '@vendure/core';
import type { SelectQueryBuilder } from 'typeorm';

import { LoyaltyService } from '../loyalty/loyalty.service';
import { RedsysPaymentAttempt } from '../redsys-payment/redsys-payment-attempt.entity';
import { RedsysTransaction } from '../redsys-payment/redsys-transaction.entity';
import { loggerCtx, MAX_ORDERS_PER_RUN, UNFINISHED_ORDER_STATES } from './constants';
import { expiryCutoff } from './expiry';

/** Pagos sin dinero de por medio: los únicos que puede tener un pedido que se borra. */
const FAILED_PAYMENT_STATES = ['Declined', 'Error', 'Cancelled'];

@Injectable()
export class AbandonedOrdersService {
    constructor(
        private connection: TransactionalConnection,
        private orderService: OrderService,
        private loyaltyService: LoyaltyService,
    ) {}

    /** Borra los pedidos sin terminar caducados. Un fallo en uno no impide borrar los demás. */
    async deleteExpired(ctx: RequestContext, now = new Date()): Promise<{ deleted: number; failed: number }> {
        const cutoff = expiryCutoff(now);
        const expired = await this.expiredOrders(ctx, cutoff)
            .select('o.id', 'id')
            .orderBy('o.updatedAt', 'ASC')
            .limit(MAX_ORDERS_PER_RUN)
            .getRawMany<{ id: ID }>();

        let deleted = 0;
        let failed = 0;
        for (const { id } of expired) {
            try {
                if (await this.deleteOne(ctx, id, cutoff)) {
                    deleted++;
                }
            } catch (err) {
                failed++;
                Logger.error(`No se pudo borrar el pedido abandonado ${id}: ${err}`, loggerCtx);
            }
        }
        Logger.info(`Pedidos abandonados: ${deleted} borrados, ${failed} con error`, loggerCtx);
        return { deleted, failed };
    }

    private deleteOne(ctx: RequestContext, orderId: ID, cutoff: Date): Promise<boolean> {
        return this.connection.withTransaction(ctx, async txCtx => {
            // Se bloquea y se vuelve a comprobar: el cliente puede haberlo retomado
            // desde que se sacó la lista.
            const order = await this.expiredOrders(txCtx, cutoff)
                .andWhere('o.id = :orderId', { orderId })
                .setLock('pessimistic_write')
                .getOne();
            if (!order) {
                return false;
            }
            // Los puntos se descuentan al canjearlos, no al pagar: hay que devolverlos. El
            // pedido va sin sus recargos cargados a propósito, porque se borran con él y no
            // hace falta recalcular su precio.
            await this.loyaltyService.cancelRedemption(txCtx, order);
            // Los pagos denegados no se borran en cascada con el pedido.
            await this.connection.getRepository(txCtx, Payment).delete({ order: { id: order.id } });
            await this.orderService.deleteOrder(txCtx, order.id);
            return true;
        });
    }

    /**
     * Pedidos sin terminar y sin cambios desde `cutoff`. Quedan fuera los que Redsys haya
     * cobrado alguna vez (p. ej. con un importe que no cuadraba: hay dinero que revisar) y
     * los que tengan un intento de pago reciente, que puede estar a punto de confirmarse.
     */
    private expiredOrders(ctx: RequestContext, cutoff: Date): SelectQueryBuilder<Order> {
        const qb = this.connection.getRepository(ctx, Order).createQueryBuilder('o');
        const livePayment = qb
            .subQuery()
            .select('1')
            .from(Payment, 'p')
            .where('p.order = o.id')
            .andWhere('p.state NOT IN (:...failedStates)')
            .getQuery();
        const approvedCharge = qb
            .subQuery()
            .select('1')
            .from(RedsysTransaction, 'rt')
            .where('rt.orderCode = o.code')
            .andWhere('rt.approved = true')
            .getQuery();
        const recentAttempt = qb
            .subQuery()
            .select('1')
            .from(RedsysPaymentAttempt, 'ra')
            .where('ra.orderCode = o.code')
            .andWhere('ra.createdAt >= :cutoff')
            .getQuery();
        return qb
            .where('o.state IN (:...states)', { states: [...UNFINISHED_ORDER_STATES] })
            .andWhere('o.orderPlacedAt IS NULL')
            .andWhere('o.updatedAt < :cutoff', { cutoff })
            .andWhere(`NOT EXISTS ${livePayment}`, { failedStates: FAILED_PAYMENT_STATES })
            .andWhere(`NOT EXISTS ${approvedCharge}`)
            .andWhere(`NOT EXISTS ${recentAttempt}`);
    }
}
