import { BulkActionComponent, DataTableBulkActionItem } from '@vendure/dashboard';
import { useLingui } from '@lingui/react/macro';
import { Printer } from 'lucide-react';
import { openAuthenticated } from '../../dashboard-extras/dashboard/open-authenticated';

export const PrintShippingLabelsBulkAction: BulkActionComponent<any> = ({ selection, table }) => {
    const { t } = useLingui();
    const ids = selection.map(item => item.id).join(',');

    return (
        <DataTableBulkActionItem
            onClick={() => {
                void openAuthenticated(`/order-tools/shipping-labels?orders=${ids}`);
                table.resetRowSelection();
            }}
            label={t`Print shipping labels`}
            icon={Printer}
        />
    );
};
