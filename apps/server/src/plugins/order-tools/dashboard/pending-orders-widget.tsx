import { Button, DashboardBaseWidget, DashboardWidgetDefinition } from '@vendure/dashboard';
import { Trans, useLingui } from '@lingui/react/macro';
import { Link } from '@tanstack/react-router';
import { CircleCheck, ClipboardList, PackageOpen } from 'lucide-react';

import { PENDING_ORDERS_LIST_PATH, PENDING_ORDERS_SHEET_URL, usePendingOrders } from './use-pending-orders';
import { openAuthenticated } from '../../dashboard-extras/dashboard/open-authenticated';

export const WIDGET_ID = 'pending-orders-widget';

/** Días de calendario entre el pago del pedido más antiguo y hoy. */
function daysSince(iso: string): number {
    const start = new Date(iso);
    start.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((today.getTime() - start.getTime()) / 86_400_000);
}

/** Página de inicio: si hay pedidos pagados sin enviar, cuántos y desde cuándo. */
export function PendingOrdersWidget() {
    const { t } = useLingui();
    const { count, oldest, isLoading } = usePendingOrders();
    const days = oldest?.orderPlacedAt ? daysSince(oldest.orderPlacedAt) : 0;
    const oldestText = days <= 0 ? t`today` : days === 1 ? t`yesterday` : t`${days} days ago`;

    return (
        <DashboardBaseWidget id={WIDGET_ID} title={t`Pending orders`} description={t`Paid and not shipped yet, from any day`}>
            {isLoading ? (
                <div className="text-sm text-muted-foreground"><Trans>Loading…</Trans></div>
            ) : count === 0 ? (
                <div className="flex items-center gap-2 text-sm">
                    <CircleCheck className="size-5 text-success" />
                    <Trans>No pending orders: everything paid has been shipped.</Trans>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <PackageOpen className="size-8 text-destructive" />
                        <div>
                            <div className="text-3xl font-semibold text-destructive">{count}</div>
                            <div className="text-sm text-muted-foreground">
                                {count === 1 ? <Trans>order to prepare</Trans> : <Trans>orders to prepare</Trans>}
                            </div>
                        </div>
                    </div>
                    {oldest?.orderPlacedAt && (
                        <p className={days >= 2 ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}>
                            <Trans>Oldest: {oldest.code}, paid {oldestText}</Trans>
                        </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" render={<Link to={PENDING_ORDERS_LIST_PATH} />}>
                            <Trans>See list</Trans>
                        </Button>
                        <Button size="sm" onClick={() => void openAuthenticated(PENDING_ORDERS_SHEET_URL)}>
                            <ClipboardList className="mr-2 h-4 w-4" />
                            <Trans>Print sheet</Trans>
                        </Button>
                    </div>
                </div>
            )}
        </DashboardBaseWidget>
    );
}

export const pendingOrdersWidget: DashboardWidgetDefinition = {
    id: WIDGET_ID,
    name: /* i18n*/ 'Pending orders',
    component: PendingOrdersWidget,
    defaultSize: { w: 6, h: 4, x: 0, y: 0 },
    minSize: { w: 3, h: 3 },
    requiresPermissions: ['ReadOrder'],
};
