import { TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ContactInfoData } from '../../types/Order';
import { FieldErrors, TEXT_LIMIT } from '../../util/customOrder/validation';
import FieldError from './FieldError.component';
import * as Styled from './CustomOrderFields.styles';

export type ContactFieldsProps = {
    contact: ContactInfoData;
    errors: FieldErrors;
    onChange: (contact: ContactInfoData) => void;
};

const FIELDS: {
    name: keyof ContactInfoData;
    labelKey: string;
    autoComplete: string;
}[] = [
    { name: 'fullName', labelKey: 'full-name', autoComplete: 'name' },
    { name: 'phoneNumber', labelKey: 'contact.phone', autoComplete: 'tel' },
    {
        name: 'address',
        labelKey: 'contact.address',
        autoComplete: 'street-address',
    },
    { name: 'city', labelKey: 'contact.city', autoComplete: 'address-level2' },
    {
        name: 'zipCode',
        labelKey: 'contact.postalCode',
        autoComplete: 'postal-code',
    },
];

const ContactFields = ({ contact, errors, onChange }: ContactFieldsProps) => {
    const { t } = useTranslation();

    return (
        <Styled.Fields className="contact-fields">
            {FIELDS.map(({ name, labelKey, autoComplete }) => (
                <TextField
                    key={name}
                    fullWidth
                    data-field={`contact.${name}`}
                    name={name}
                    label={t(labelKey)}
                    autoComplete={autoComplete}
                    value={contact[name]}
                    onChange={(event) =>
                        onChange({ ...contact, [name]: event.target.value })
                    }
                    error={Boolean(errors[`contact.${name}`])}
                    helperText={
                        errors[`contact.${name}`] && (
                            <FieldError
                                messageKey={errors[`contact.${name}`]}
                            />
                        )
                    }
                    inputProps={{ maxLength: TEXT_LIMIT }}
                />
            ))}
        </Styled.Fields>
    );
};

export default ContactFields;
