import { PluginCommonModule, VendurePlugin } from '@vendure/core';
import { gql } from 'graphql-tag';

import { LoyaltyPlugin } from '../loyalty/loyalty.plugin';
import { AbandonedOrdersService } from './abandoned-orders.service';
import { deleteAbandonedOrdersTask } from './delete-abandoned-orders.task';
import { OrderExpiryResolver } from './order-expiry.resolver';

/**
 * Borra de la base de datos, una vez al día, los pedidos empezados y no terminados que
 * llevan 30 días sin cambios (carritos de invitados incluidos), devolviendo antes los
 * puntos canjeados en ellos. Nunca toca un pedido pagado, cancelado o con un cobro de
 * Redsys por revisar.
 *
 * La Shop API expone `Order.expiresAt` para que la tienda avise de la fecha. La tarea
 * se ve, y se puede lanzar o pausar, en el dashboard: Sistema → Tareas programadas.
 */
@VendurePlugin({
    imports: [PluginCommonModule, LoyaltyPlugin],
    providers: [AbandonedOrdersService],
    configuration: config => {
        config.schedulerOptions.tasks = [...(config.schedulerOptions.tasks ?? []), deleteAbandonedOrdersTask];
        return config;
    },
    shopApiExtensions: {
        schema: gql`
            extend type Order {
                "Hasta cuándo se guarda un pedido sin terminar; cualquier cambio en él amplía el plazo. Null si ya está hecho."
                expiresAt: DateTime
            }
        `,
        resolvers: [OrderExpiryResolver],
    },
    compatibility: '^3.0.0',
})
export class AbandonedOrdersPlugin {}
