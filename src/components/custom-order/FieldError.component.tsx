import { useTranslation } from 'react-i18next';

const FieldError = ({ messageKey }: { messageKey?: string }) => {
    const { t } = useTranslation();
    if (!messageKey) return null;
    return (
        <span className="field-error" role="alert">
            {t(messageKey)}
        </span>
    );
};

export default FieldError;
