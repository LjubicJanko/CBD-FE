import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
    Button,
    FormControlLabel,
    IconButton,
    Switch,
    TextField,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SIZES, Size } from '../../types/CustomOrder';
import {
    activeKits,
    canCopyFromHome,
    copyFromHome,
    countPieces,
    Draft,
    emptyEntries,
    hasContent,
    KitKey,
    kitTitle,
    MAX_ROWS,
    newRow,
    parseKitKey,
    PlayerRow,
    RoleEntries,
    setNamed,
    toLines,
} from '../../util/customOrder/draft';
import {
    FieldErrors,
    MAX_QUANTITY,
    NAME_LIMIT,
} from '../../util/customOrder/validation';
import ConfirmModal from '../modals/confirm-modal/ConfirmModal.component';
import FieldError from './FieldError.component';
import RepeatedNumberWarnings from './RepeatedNumberWarnings.component';
import * as Styled from './PlayersEditor.styles';

export type PlayersEditorProps = {
    draft: Draft;
    errors: FieldErrors;
    onChange: (key: KitKey, entries: RoleEntries) => void;
    onFocusRow?: (key: KitKey, row: number) => void;
};

type Confirmation = { text: string; apply: () => void };

const digitsOnly = (value: string) => value.replace(/\D/g, '');

const PlayersEditor = ({
    draft,
    errors,
    onChange,
    onFocusRow,
}: PlayersEditorProps) => {
    const { t } = useTranslation();
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const applyOrConfirm = (
        needsConfirmation: boolean,
        textKey: string,
        apply: () => void
    ) => {
        if (!needsConfirmation) {
            apply();
            return;
        }
        setConfirmation({ text: t(textKey), apply });
    };

    const renderRows = (key: KitKey, entries: RoleEntries) => {
        const updateRow = (index: number, changes: Partial<PlayerRow>) =>
            onChange(key, {
                ...entries,
                rows: entries.rows.map((row, i) =>
                    i === index ? { ...row, ...changes } : row
                ),
            });
        const errorOf = (index: number, field: string) =>
            errors[`row.${key}.${index}.${field}`];
        const fieldName = (index: number, field: string) =>
            t('customOrder.players.fieldOfPlayer', {
                FIELD: t(`customOrder.players.${field}`),
                ROW: index + 1,
            });

        return (
            <>
                {entries.rows.map((row, index) => (
                    <div
                        key={row.id}
                        className="players__row"
                        onFocus={() => onFocusRow?.(key, index)}
                    >
                        <TextField
                            size="small"
                            data-field={`row.${key}.${index}.name`}
                            label={t('customOrder.players.name')}
                            value={row.name}
                            onChange={(event) =>
                                updateRow(index, { name: event.target.value })
                            }
                            error={Boolean(errorOf(index, 'name'))}
                            inputProps={{
                                maxLength: NAME_LIMIT,
                                'aria-label': fieldName(index, 'name'),
                            }}
                        />
                        <TextField
                            size="small"
                            data-field={`row.${key}.${index}.number`}
                            label={t('customOrder.players.number')}
                            value={row.number}
                            onChange={(event) =>
                                updateRow(index, {
                                    number: digitsOnly(event.target.value),
                                })
                            }
                            error={Boolean(errorOf(index, 'number'))}
                            inputProps={{
                                maxLength: 2,
                                inputMode: 'numeric',
                                'aria-label': fieldName(index, 'number'),
                            }}
                        />
                        <TextField
                            size="small"
                            select
                            SelectProps={{ native: true }}
                            InputLabelProps={{ shrink: true }}
                            data-field={`row.${key}.${index}.size`}
                            label={t('customOrder.players.size')}
                            value={row.size}
                            onChange={(event) =>
                                updateRow(index, {
                                    size: event.target.value as Size,
                                })
                            }
                            error={Boolean(errorOf(index, 'size'))}
                            inputProps={{
                                'aria-label': fieldName(index, 'size'),
                            }}
                        >
                            <option value="">-</option>
                            {SIZES.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </TextField>
                        <IconButton
                            aria-label={t('customOrder.players.remove', {
                                ROW: index + 1,
                            })}
                            disabled={entries.rows.length === 1}
                            onClick={() =>
                                onChange(key, {
                                    ...entries,
                                    rows: entries.rows.filter(
                                        (_, i) => i !== index
                                    ),
                                })
                            }
                        >
                            <DeleteOutlineIcon />
                        </IconButton>
                        {['name', 'number', 'size'].map(
                            (field) =>
                                errorOf(index, field) && (
                                    <FieldError
                                        key={field}
                                        messageKey={errorOf(index, field)}
                                    />
                                )
                        )}
                    </div>
                ))}
                <Button
                    className="players__add"
                    variant="outlined"
                    disabled={entries.rows.length >= MAX_ROWS}
                    onClick={() =>
                        onChange(key, {
                            ...entries,
                            rows: [
                                ...entries.rows,
                                newRow(
                                    entries.rows[entries.rows.length - 1]?.size
                                ),
                            ],
                        })
                    }
                >
                    {t('customOrder.players.add')}
                </Button>
            </>
        );
    };

    const renderQuantities = (key: KitKey, entries: RoleEntries) => (
        <div className="players__quantities">
            {SIZES.map((size) => (
                <TextField
                    key={size}
                    size="small"
                    data-field={`qty.${key}.${size}`}
                    label={size}
                    placeholder="0"
                    InputLabelProps={{ shrink: true }}
                    value={entries.quantities[size] ?? ''}
                    onChange={(event) => {
                        onFocusRow?.(key, 0);
                        onChange(key, {
                            ...entries,
                            quantities: {
                                ...entries.quantities,
                                [size]: digitsOnly(event.target.value),
                            },
                        });
                    }}
                    error={Boolean(errors[`qty.${key}.${size}`])}
                    helperText={
                        errors[`qty.${key}.${size}`] && (
                            <FieldError
                                messageKey={errors[`qty.${key}.${size}`]}
                            />
                        )
                    }
                    inputProps={{
                        inputMode: 'numeric',
                        maxLength: String(MAX_QUANTITY).length,
                    }}
                />
            ))}
        </div>
    );

    const renderKit = (key: KitKey) => {
        const entries = draft.entries[key] ?? emptyEntries();
        const title = kitTitle(t, parseKitKey(key));

        return (
            <section
                key={key}
                className="players__kit"
                aria-label={title}
                data-field={`lines.${key}`}
            >
                <h3>{title}</h3>
                <FormControlLabel
                    label={t('customOrder.players.named')}
                    control={
                        <Switch
                            checked={entries.named}
                            onChange={(event) => {
                                const next = setNamed(
                                    entries,
                                    event.target.checked
                                );
                                applyOrConfirm(
                                    next.discards,
                                    'customOrder.confirm.discard',
                                    () => onChange(key, next.entries)
                                );
                            }}
                        />
                    }
                />
                {canCopyFromHome(draft, key) && (
                    <Button
                        className="players__copy"
                        onClick={() =>
                            applyOrConfirm(
                                hasContent(entries),
                                'customOrder.confirm.overwrite',
                                () => onChange(key, copyFromHome(draft, key))
                            )
                        }
                    >
                        {t('customOrder.players.copyFromHome')}
                    </Button>
                )}
                {entries.named
                    ? renderRows(key, entries)
                    : renderQuantities(key, entries)}
                <FieldError messageKey={errors[`lines.${key}`]} />
                <p className="players__total">
                    {t('customOrder.players.total', {
                        TOTAL: countPieces(toLines(entries)),
                    })}
                </p>
            </section>
        );
    };

    return (
        <Styled.PlayersEditorContainer className="players">
            {activeKits(draft).map(renderKit)}
            <RepeatedNumberWarnings draft={draft} />
            <ConfirmModal
                isOpen={confirmation !== null}
                text={confirmation?.text ?? ''}
                hideNote
                onConfirm={() => {
                    confirmation?.apply();
                    setConfirmation(null);
                }}
                onCancel={() => setConfirmation(null)}
            />
        </Styled.PlayersEditorContainer>
    );
};

export default PlayersEditor;
