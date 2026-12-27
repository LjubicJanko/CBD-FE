import { Checkbox, FormControlLabel, Switch } from '@mui/material';
import { useTranslation } from 'react-i18next';
import FieldError from '../../components/custom-order/FieldError.component';
import { Variant } from '../../types/CustomOrder';
import {
    Draft,
    rolesFor,
    setAway,
    toggleRole,
} from '../../util/customOrder/draft';
import { FieldErrors } from '../../util/customOrder/validation';

export type KitsStepProps = {
    draft: Draft;
    errors: FieldErrors;
    onChange: (next: Draft) => void;
};

const KitsStep = ({ draft, errors, onChange }: KitsStepProps) => {
    const { t } = useTranslation();
    const roles = rolesFor(draft.sport);

    const renderRoles = (variant: Variant) => (
        <div className="kits__roles">
            {roles.map((role) => (
                <FormControlLabel
                    key={role}
                    label={t(`customOrder.role.${role}`)}
                    control={
                        <Checkbox
                            checked={draft.roles[variant].includes(role)}
                            disabled={roles.length === 1}
                            onChange={(event) =>
                                onChange(
                                    toggleRole(
                                        draft,
                                        variant,
                                        role,
                                        event.target.checked
                                    )
                                )
                            }
                        />
                    }
                />
            ))}
        </div>
    );

    return (
        <div className="kits">
            <fieldset className="kits__kit" data-field="roles.HOME">
                <legend>{t('customOrder.variant.HOME')}</legend>
                <p>{t('customOrder.kits.homeRequired')}</p>
                {renderRoles('HOME')}
                <FieldError messageKey={errors['roles.HOME']} />
            </fieldset>
            <fieldset className="kits__kit" data-field="roles.AWAY">
                <legend>{t('customOrder.variant.AWAY')}</legend>
                <FormControlLabel
                    label={t('customOrder.kits.addAway')}
                    control={
                        <Switch
                            checked={draft.away}
                            onChange={(event) =>
                                onChange(setAway(draft, event.target.checked))
                            }
                        />
                    }
                />
                {draft.away && renderRoles('AWAY')}
                <FieldError messageKey={errors['roles.AWAY']} />
            </fieldset>
        </div>
    );
};

export default KitsStep;
