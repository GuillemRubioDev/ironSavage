import { Badge, Button } from '@vendure/dashboard';
import { Trans } from '@lingui/react/macro';
import { ClipboardList } from 'lucide-react';

import { PENDING_ORDERS_SHEET_URL, usePendingOrders } from './use-pending-orders';
import { openAuthenticated } from '../../dashboard-extras/dashboard/open-authenticated';

/** Botón de la lista de pedidos: abre la hoja con todos los pendientes y enseña cuántos hay. */
export function PendingOrdersButton() {
    const { count, isLoading } = usePendingOrders();
    return (
        <Button variant="outline" size="sm" onClick={() => void openAuthenticated(PENDING_ORDERS_SHEET_URL)}>
            <ClipboardList className="mr-2 h-4 w-4" />
            <Trans>Pending orders</Trans>
            {!isLoading && (
                <Badge variant={count > 0 ? 'destructive' : 'secondary'} className="ml-2">
                    {count}
                </Badge>
            )}
        </Button>
    );
}
