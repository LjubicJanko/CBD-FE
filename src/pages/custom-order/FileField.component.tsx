import { Button } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import FieldError from '../../components/custom-order/FieldError.component';
import { ACCEPTED_TYPES, prepareImage } from '../../util/customOrder/files';

export type FileFieldProps = {
    label: string;
    file: File | null;
    lost: boolean;
    onChange: (file: File | null) => void;
};

const FileField = ({ label, file, lost, onChange }: FileFieldProps) => {
    const { t } = useTranslation();
    const [errorKey, setErrorKey] = useState<string>();

    const handleSelect = async (selected: File) => {
        const result = await prepareImage(selected);
        if ('error' in result) {
            setErrorKey(result.error);
            return;
        }
        setErrorKey(undefined);
        onChange(result.file);
    };

    return (
        <div className="file-field">
            <Button component="label" variant="outlined">
                {label}
                <input
                    type="file"
                    className="file-field__input"
                    accept={ACCEPTED_TYPES.join(',')}
                    aria-label={label}
                    onChange={(event) => {
                        const selected = event.target.files?.[0];
                        event.target.value = '';
                        if (selected) void handleSelect(selected);
                    }}
                />
            </Button>
            {file && (
                <span className="file-field__name">
                    {file.name}
                    <Button
                        aria-label={`${t('delete')}: ${label}`}
                        onClick={() => onChange(null)}
                    >
                        {t('delete')}
                    </Button>
                </span>
            )}
            {!file && lost && (
                <span className="file-field__lost" role="status">
                    {t('customOrder.file.addAgain')}
                </span>
            )}
            <FieldError messageKey={errorKey} />
        </div>
    );
};

export default FileField;
