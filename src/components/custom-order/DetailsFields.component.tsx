import { Checkbox, FormControlLabel, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Draft } from '../../util/customOrder/draft';
import {
    BRIEF_LIMIT,
    FieldErrors,
    TEAM_NAME_LIMIT,
} from '../../util/customOrder/validation';
import FieldError from './FieldError.component';
import * as Styled from './CustomOrderFields.styles';

export type DetailsFieldsProps = {
    draft: Draft;
    errors: FieldErrors;
    onChange: (changes: Partial<Draft>) => void;
};

const DetailsFields = ({ draft, errors, onChange }: DetailsFieldsProps) => {
    const { t } = useTranslation();

    return (
        <Styled.Fields className="details-fields">
            {draft.designType === 'CUSTOM' && (
                <TextField
                    fullWidth
                    multiline
                    minRows={4}
                    data-field="brief"
                    label={t('customOrder.design.brief')}
                    placeholder={t('customOrder.design.briefPlaceholder')}
                    value={draft.brief}
                    onChange={(event) =>
                        onChange({ brief: event.target.value })
                    }
                    error={Boolean(errors.brief)}
                    helperText={
                        errors.brief && <FieldError messageKey={errors.brief} />
                    }
                    inputProps={{ maxLength: BRIEF_LIMIT }}
                />
            )}
            <TextField
                fullWidth
                data-field="teamName"
                label={t('customOrder.design.teamName')}
                value={draft.teamName}
                onChange={(event) => onChange({ teamName: event.target.value })}
                error={Boolean(errors.teamName)}
                helperText={
                    errors.teamName && (
                        <FieldError messageKey={errors.teamName} />
                    )
                }
                inputProps={{ maxLength: TEAM_NAME_LIMIT }}
            />
            <FormControlLabel
                label={t('customOrder.design.printTeamName')}
                control={
                    <Checkbox
                        checked={draft.printTeamName}
                        onChange={(event) =>
                            onChange({ printTeamName: event.target.checked })
                        }
                    />
                }
            />
        </Styled.Fields>
    );
};

export default DetailsFields;
