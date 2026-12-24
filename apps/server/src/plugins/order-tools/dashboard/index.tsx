import { defineDashboardExtension } from '@vendure/dashboard';

import { OrderStateRowColorCell } from './order-state-row-colors';
import { PendingOrdersButton } from './pending-orders-button';
import { pendingOrdersWidget } from './pending-orders-widget';
import { PrintShippingLabelButton } from './print-shipping-label-button';
import { PrintShippingLabelsBulkAction } from './print-shipping-labels-bulk-action';

defineDashboardExtension({
    widgets: [pendingOrdersWidget],
    actionBarItems: [
        {
            pageId: 'order-detail',
            component: ({ context }) => <PrintShippingLabelButton context={context} />,
        },
        {
            pageId: 'order-list',
            component: () => <PendingOrdersButton />,
        },
    ],
    dataTables: [
        {
            pageId: 'order-list',
            bulkActions: [{ component: PrintShippingLabelsBulkAction }],
            // Fondo de cada fila según el estado del pedido (ver order-state-row-colors.tsx).
            displayComponents: [{ column: 'updatedAt', component: OrderStateRowColorCell }],
        },
    ],
});
