import { ScheduledTask } from '@vendure/core';

import { AbandonedOrdersService } from './abandoned-orders.service';
import { ABANDONED_ORDER_DAYS } from './constants';

export const deleteAbandonedOrdersTask = new ScheduledTask({
    id: 'delete-abandoned-orders',
    description: `Borra los pedidos sin terminar que llevan ${ABANDONED_ORDER_DAYS} días sin cambios`,
    schedule: cron => cron.everyDayAt(4, 0),
    timeout: '10m',
    execute: ({ injector, scheduledContext }) => injector.get(AbandonedOrdersService).deleteExpired(scheduledContext),
});
