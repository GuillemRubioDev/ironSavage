/**
 * Color de fondo de cada estado de pedido, el mismo en la lista de pedidos del
 * dashboard y en la hoja de pendientes. Colores con transparencia para que se lean
 * igual en el tema claro y en el oscuro. Los estados sin color (carritos sin pagar,
 * borradores) se quedan con el fondo normal.
 */
export const ORDER_STATE_COLORS: Record<string, string> = {
    // Pagado: hay que prepararlo (el que más debe llamar la atención).
    PaymentSettled: 'rgba(245, 158, 11, 0.22)',
    InPreparation: 'rgba(59, 130, 246, 0.16)',
    ReadyToShip: 'rgba(139, 92, 246, 0.16)',
    PartiallyShipped: 'rgba(20, 184, 166, 0.16)',
    Shipped: 'rgba(20, 184, 166, 0.16)',
    PartiallyDelivered: 'rgba(34, 197, 94, 0.16)',
    Delivered: 'rgba(34, 197, 94, 0.16)',
    Cancelled: 'rgba(107, 114, 128, 0.16)',
};
