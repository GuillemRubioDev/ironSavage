export const loggerCtx = 'AbandonedOrdersPlugin';

/** Días sin cambios tras los que se borra un pedido sin terminar. */
export const ABANDONED_ORDER_DAYS = 30;

/** Estados de un pedido empezado y aún sin pagar. */
export const UNFINISHED_ORDER_STATES = ['AddingItems', 'ArrangingPayment'] as const;

/** Pedidos que se borran como mucho en cada ejecución; el resto queda para el día siguiente. */
export const MAX_ORDERS_PER_RUN = 1000;
