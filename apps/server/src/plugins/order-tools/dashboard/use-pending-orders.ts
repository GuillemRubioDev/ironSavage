import { api } from '@vendure/dashboard';
import { graphql } from '@/gql';
import { useQuery } from '@tanstack/react-query';

/**
 * Estados de los pedidos pendientes del almacén (pagados, aún sin enviar). Es la
 * misma lista que ORDER_STATES_TO_PREPARE de warehouse-order-process.ts; se repite
 * aquí porque el código del dashboard no importa módulos del servidor.
 */
export const PENDING_ORDER_STATES = ['PaymentSettled', 'InPreparation', 'ReadyToShip'];

/** URL de la hoja imprimible con todos los pendientes (OrderToolsController). */
export const PENDING_ORDERS_SHEET_URL = '/order-tools/pending-orders';

/** Lista de pedidos del dashboard filtrada por los estados pendientes, el más antiguo primero. */
export const PENDING_ORDERS_LIST_PATH = `/orders?sort=orderPlacedAt&filters=${encodeURIComponent(
    JSON.stringify([{ id: 'state', value: PENDING_ORDER_STATES }]),
)}`;

const pendingOrdersQuery = graphql(`
    query PendingOrdersSummary($states: [String!]!) {
        orders(options: { filter: { state: { in: $states } }, sort: { orderPlacedAt: ASC }, take: 1 }) {
            totalItems
            items {
                id
                code
                orderPlacedAt
            }
        }
    }
`);

/** Cuántos pedidos hay pendientes de enviar y cuál es el más antiguo. Se refresca cada minuto. */
export function usePendingOrders() {
    const { data, isLoading } = useQuery({
        queryKey: ['pending-orders-summary'],
        queryFn: () => api.query(pendingOrdersQuery, { states: PENDING_ORDER_STATES }),
        refetchInterval: 60_000,
    });
    return {
        isLoading,
        count: data?.orders.totalItems ?? 0,
        oldest: data?.orders.items[0] ?? null,
    };
}
