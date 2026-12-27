import CloseIcon from '@mui/icons-material/Close';
import { Alert, Button, IconButton } from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orderService } from '../../api';
import ContactFields from '../../components/custom-order/ContactFields.component';
import DetailsFields from '../../components/custom-order/DetailsFields.component';
import PlayersEditor from '../../components/custom-order/PlayersEditor.component';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { CustomOrder } from '../../types/CustomOrder';
import { OrderTracking } from '../../types/Order';
import { Draft, draftFromOrder } from '../../util/customOrder/draft';
import { focusField } from '../../util/customOrder/focusField';
import { buildEditRequest } from '../../util/customOrder/payload';
import {
    RequestFailure,
    toRequestFailure,
} from '../../util/customOrder/requestError';
import {
    FieldErrors,
    validateBrief,
    validateContact,
    validatePlayers,
    validateTeamName,
} from '../../util/customOrder/validation';
import * as Styled from './CustomOrderEditForm.styles';

export type CustomOrderEditFormProps = {
    tenantSlug: string;
    order: OrderTracking & { customOrder: CustomOrder };
    onSaved: (order: OrderTracking) => void;
    onConflict: () => void;
    onCancel: () => void;
};

const validate = (draft: Draft): FieldErrors => ({
    ...validateBrief(draft),
    ...validateTeamName(draft),
    ...validatePlayers(draft),
    ...validateContact(draft.contact),
});

const CustomOrderEditForm = ({
    tenantSlug,
    order,
    onSaved,
    onConflict,
    onCancel,
}: CustomOrderEditFormProps) => {
    const { t } = useTranslation();
    const { isLocked, acquire, release } = useSubmitLock();

    const [draft, setDraft] = useState(() =>
        draftFromOrder(order.customOrder, order.name, order.contactInfo)
    );
    const [attempted, setAttempted] = useState(false);
    const [serverErrors, setServerErrors] = useState<FieldErrors>({});
    const [failure, setFailure] = useState<RequestFailure['kind']>();
    const [focusRequest, setFocusRequest] = useState(0);

    const errors = useMemo(
        () => ({ ...(attempted ? validate(draft) : {}), ...serverErrors }),
        [attempted, draft, serverErrors]
    );
    const errorsRef = useRef(errors);
    errorsRef.current = errors;

    useEffect(() => {
        if (focusRequest > 0) focusField(Object.keys(errorsRef.current)[0]);
    }, [focusRequest]);

    const update = (changes: Partial<Draft>) => {
        setServerErrors({});
        setDraft((current) => ({ ...current, ...changes }));
    };

    const save = async () => {
        if (Object.keys(validate(draft)).length > 0) {
            setAttempted(true);
            setFocusRequest((count) => count + 1);
            return;
        }
        if (!acquire()) return;
        setFailure(undefined);
        try {
            onSaved(
                await orderService.editCustomOrder(
                    tenantSlug,
                    order.trackingId,
                    buildEditRequest(draft)
                )
            );
        } catch (error) {
            console.error(error);
            release();
            const { kind, field, fieldMessageKey } = toRequestFailure(error);
            if (kind === 'conflict') {
                onConflict();
                return;
            }
            setFailure(kind);
            if (field && fieldMessageKey) {
                setServerErrors({ [field]: fieldMessageKey });
                setFocusRequest((count) => count + 1);
            }
        }
    };

    return (
        <Styled.EditForm
            className="custom-order-edit"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                void save();
            }}
        >
            <div className="custom-order-edit__header">
                <h2>{t('customOrder.tracking.edit')}</h2>
                <IconButton aria-label={t('cancel')} onClick={onCancel}>
                    <CloseIcon />
                </IconButton>
            </div>
            <DetailsFields draft={draft} errors={errors} onChange={update} />
            <h3>{t('customOrder.steps.players')}</h3>
            <PlayersEditor
                draft={draft}
                errors={errors}
                onChange={(key, entries) => {
                    setServerErrors({});
                    setDraft((current) => ({
                        ...current,
                        entries: { ...current.entries, [key]: entries },
                    }));
                }}
            />
            <h3>{t('contact-info')}</h3>
            <ContactFields
                contact={draft.contact}
                errors={errors}
                onChange={(contact) => update({ contact })}
            />
            {failure && (
                <Alert severity="error">
                    {t(
                        failure === 'limit'
                            ? 'customOrder.failure.general'
                            : `customOrder.failure.${failure}`
                    )}
                </Alert>
            )}
            <div className="custom-order-edit__actions">
                <Button variant="outlined" onClick={onCancel}>
                    {t('cancel')}
                </Button>
                <Button type="submit" variant="contained" disabled={isLocked}>
                    {t('save')}
                </Button>
            </div>
        </Styled.EditForm>
    );
};

export default CustomOrderEditForm;
