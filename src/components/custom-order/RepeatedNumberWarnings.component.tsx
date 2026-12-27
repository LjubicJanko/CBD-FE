import { Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Draft, repeatedNumbers, VARIANTS } from '../../util/customOrder/draft';

const RepeatedNumberWarnings = ({ draft }: { draft: Draft }) => {
    const { t } = useTranslation();

    return (
        <>
            {VARIANTS.map((variant) => {
                const numbers = repeatedNumbers(draft, variant);
                return (
                    numbers.length > 0 && (
                        <Alert key={variant} severity="warning">
                            {t('customOrder.players.repeated', {
                                KIT: t(`customOrder.variant.${variant}`),
                                NUMBERS: numbers.join(', '),
                            })}
                        </Alert>
                    )
                );
            })}
        </>
    );
};

export default RepeatedNumberWarnings;
