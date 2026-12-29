import { Button, PageContextValue } from '@vendure/dashboard';
import { Trans } from '@lingui/react/macro';
import { Printer } from 'lucide-react';
import { openAuthenticated } from '../../dashboard-extras/dashboard/open-authenticated';

export function PrintShippingLabelButton({ context }: { context: PageContextValue }) {
    const orderId = context.entity?.id;
    if (!orderId) return null;

    return (
        <Button
            variant="outline"
            size="sm"
            onClick={() => void openAuthenticated(`/order-tools/shipping-labels?orders=${orderId}`)}
        >
            <Printer className="mr-2 h-4 w-4" />
            <Trans>Print shipping label</Trans>
        </Button>
    );
}
