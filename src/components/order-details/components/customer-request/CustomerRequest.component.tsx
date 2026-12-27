import DownloadIcon from '@mui/icons-material/Download';
import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { orderService } from '../../../../api';
import { useSnackbar } from '../../../../hooks/useSnackbar';
import { CustomOrder, FileKind } from '../../../../types/CustomOrder';
import CustomOrderSummary from '../../../custom-order/CustomOrderSummary.component';
import * as Styled from './CustomerRequest.styles';

export type CustomerRequestProps = {
    orderId: number;
    trackingId: string;
    name: string;
    customOrder: CustomOrder;
};

const EXTENSIONS: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
};

const CustomerRequest = ({
    orderId,
    trackingId,
    name,
    customOrder,
}: CustomerRequestProps) => {
    const { t } = useTranslation();
    const { showSnackbar } = useSnackbar();

    const download = async (kind: FileKind) => {
        try {
            const blob = await orderService.downloadOrderFile(orderId, kind);
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${trackingId}-${kind.toLowerCase()}.${
                EXTENSIONS[blob.type] ?? 'img'
            }`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error(error);
            showSnackbar(t('customOrder.staff.downloadFailed'), 'error');
        }
    };

    return (
        <Styled.CustomerRequestContainer className="customer-request">
            <div className="customer-request__downloads">
                {customOrder.hasLogo && (
                    <Button
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={() => download('LOGO')}
                    >
                        {t('customOrder.staff.downloadLogo')}
                    </Button>
                )}
                {customOrder.hasReference && (
                    <Button
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={() => download('REFERENCE')}
                    >
                        {t('customOrder.staff.downloadReference')}
                    </Button>
                )}
            </div>
            <CustomOrderSummary order={customOrder} name={name} />
        </Styled.CustomerRequestContainer>
    );
};

export default CustomerRequest;
