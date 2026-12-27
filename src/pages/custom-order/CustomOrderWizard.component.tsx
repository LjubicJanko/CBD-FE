import { Alert, Button, CircularProgress } from '@mui/material';
import classNames from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orderService } from '../../api';
import ContactFields from '../../components/custom-order/ContactFields.component';
import CustomOrderSummary from '../../components/custom-order/CustomOrderSummary.component';
import PlayersEditor from '../../components/custom-order/PlayersEditor.component';
import RepeatedNumberWarnings from '../../components/custom-order/RepeatedNumberWarnings.component';
import JerseyPreview from '../../components/jersey-preview/JerseyPreview.component';
import ConfirmModal from '../../components/modals/confirm-modal/ConfirmModal.component';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import {
    activeKits,
    changeDesignType,
    changeSport,
    discardsEntries,
    Draft,
    emptyDraft,
    KitKey,
    kitTitle,
    parseKitKey,
} from '../../util/customOrder/draft';
import {
    clearDraft,
    loadDraft,
    saveDraft,
} from '../../util/customOrder/draftStorage';
import { focusField } from '../../util/customOrder/focusField';
import {
    buildCreateRequest,
    buildFormData,
    CustomOrderFiles,
    orderFromDraft,
} from '../../util/customOrder/payload';
import {
    RequestFailure,
    toRequestFailure,
} from '../../util/customOrder/requestError';
import {
    FieldErrors,
    firstInvalidStep,
    Step,
    STEPS,
    validateStep,
} from '../../util/customOrder/validation';
import { previewLook } from '../../util/jersey/previewLook';
import ChoiceGroup from './ChoiceGroup.component';
import DesignStep from './DesignStep.component';
import KitsStep from './KitsStep.component';
import SuccessView from './SuccessView.component';

const stepOfField = (field: string): Step =>
    field.startsWith('contact.') ? 'contact' : 'design';

const CustomOrderWizard = ({ tenantSlug }: { tenantSlug: string }) => {
    const { t } = useTranslation();
    const { isLocked, acquire, release } = useSubmitLock();

    const [saved] = useState(() => loadDraft(tenantSlug));
    const [draft, setDraft] = useState<Draft>(
        () => saved?.draft ?? emptyDraft()
    );
    const [step, setStep] = useState<Step>(saved?.step ?? 'basics');
    const [files, setFiles] = useState<CustomOrderFiles>({});
    const [lost, setLost] = useState({
        logo: saved?.hadLogo ?? false,
        reference: saved?.hadReference ?? false,
    });
    const [attempted, setAttempted] = useState(false);
    const [serverErrors, setServerErrors] = useState<FieldErrors>({});
    const [failure, setFailure] = useState<RequestFailure['kind']>();
    const [trackingId, setTrackingId] = useState<string>();
    const [sending, setSending] = useState(false);
    const [focusRequest, setFocusRequest] = useState(0);
    const [focusedRow, setFocusedRow] = useState<{
        kit: KitKey;
        row: number;
    }>({ kit: 'HOME_PLAYER', row: 0 });
    const [pending, setPending] = useState<{ apply: () => void } | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const shownStep = useRef(step);

    const errors = useMemo(
        () => ({
            ...(attempted ? validateStep(step, draft) : {}),
            ...serverErrors,
        }),
        [attempted, step, draft, serverErrors]
    );
    const errorsRef = useRef(errors);
    errorsRef.current = errors;

    useEffect(() => {
        if (trackingId) return;
        saveDraft(tenantSlug, {
            draft,
            step,
            hadLogo: Boolean(files.logo) || lost.logo,
            hadReference: Boolean(files.reference) || lost.reference,
        });
    }, [tenantSlug, draft, step, files, lost, trackingId]);

    useEffect(() => {
        if (shownStep.current === step) return;
        shownStep.current = step;
        heading.current?.focus();
    }, [step]);

    useEffect(() => {
        if (focusRequest > 0) focusField(Object.keys(errorsRef.current)[0]);
    }, [focusRequest]);

    const kits = activeKits(draft);
    const kit = kits.includes(focusedRow.kit) ? focusedRow.kit : kits[0];
    const row = kit === focusedRow.kit ? focusedRow.row : 0;
    const look = useMemo(() => previewLook(draft, kit, row), [draft, kit, row]);

    const update = (changes: Partial<Draft>) => {
        setServerErrors({});
        setDraft((current) => ({ ...current, ...changes }));
    };

    const changeFiles = (changes: CustomOrderFiles) => {
        setFiles((current) => ({ ...current, ...changes }));
        setLost((current) => ({
            logo: 'logo' in changes ? false : current.logo,
            reference: 'reference' in changes ? false : current.reference,
        }));
    };

    const changeOrConfirm = (next: Draft) => {
        const dropsReference =
            next.designType === 'TEMPLATE' && Boolean(files.reference);
        const apply = () => {
            setDraft(next);
            if (next.designType === 'TEMPLATE') {
                changeFiles({ reference: null });
            }
        };
        if (discardsEntries(draft, next) || dropsReference) {
            setPending({ apply });
            return;
        }
        apply();
    };

    const goTo = (target: Step) => {
        setAttempted(false);
        setServerErrors({});
        setFailure(undefined);
        setStep(target);
    };

    const showInvalid = (target: Step) => {
        setStep(target);
        shownStep.current = target;
        setAttempted(true);
        setFocusRequest((count) => count + 1);
    };

    const next = () => {
        if (
            Object.keys({ ...validateStep(step, draft), ...serverErrors })
                .length > 0
        ) {
            showInvalid(step);
            return;
        }
        goTo(STEPS[STEPS.indexOf(step) + 1]);
    };

    const templateName = (key: string) => t(`customOrder.template.${key}`);

    const send = async () => {
        const invalid = firstInvalidStep(draft);
        if (invalid) {
            showInvalid(invalid.step);
            return;
        }
        if (!acquire()) return;
        setSending(true);
        setFailure(undefined);
        try {
            const request = buildCreateRequest(draft, templateName);
            const created = await orderService.createCustomOrder(
                tenantSlug,
                buildFormData(request, files)
            );
            clearDraft(tenantSlug);
            setTrackingId(created.trackingId);
        } catch (error) {
            console.error(error);
            release();
            setSending(false);
            const { kind, field, fieldMessageKey } = toRequestFailure(error);
            setFailure(kind);
            if (field && fieldMessageKey) {
                setServerErrors({ [field]: fieldMessageKey });
                setStep(stepOfField(field));
                shownStep.current = stepOfField(field);
                setFocusRequest((count) => count + 1);
            }
        }
    };

    if (trackingId) {
        return <SuccessView tenantSlug={tenantSlug} trackingId={trackingId} />;
    }

    const renderStep = () => {
        switch (step) {
            case 'basics':
                return (
                    <>
                        <ChoiceGroup
                            name="sport"
                            legend={t('customOrder.basics.sport')}
                            value={draft.sport}
                            errorKey={errors.sport}
                            choices={(['FOOTBALL', 'BASKETBALL'] as const).map(
                                (value) => ({
                                    value,
                                    label: t(`customOrder.sport.${value}`),
                                })
                            )}
                            onChange={(sport) =>
                                changeOrConfirm(changeSport(draft, sport))
                            }
                        />
                        <ChoiceGroup
                            name="itemType"
                            legend={t('customOrder.basics.itemType')}
                            value={draft.itemType}
                            errorKey={errors.itemType}
                            choices={(['JERSEY', 'FULL_KIT'] as const).map(
                                (value) => ({
                                    value,
                                    label: t(`customOrder.itemType.${value}`),
                                    description: t(
                                        `customOrder.itemTypeHint.${value}`
                                    ),
                                })
                            )}
                            onChange={(itemType) => update({ itemType })}
                        />
                        <ChoiceGroup
                            name="designType"
                            legend={t('customOrder.basics.designType')}
                            value={draft.designType}
                            errorKey={errors.designType}
                            choices={(['TEMPLATE', 'CUSTOM'] as const).map(
                                (value) => ({
                                    value,
                                    label: t(`customOrder.designType.${value}`),
                                    description: t(
                                        `customOrder.designTypeHint.${value}`
                                    ),
                                })
                            )}
                            onChange={(designType) =>
                                changeOrConfirm(
                                    changeDesignType(draft, designType)
                                )
                            }
                        />
                    </>
                );
            case 'kits':
                return (
                    <KitsStep
                        draft={draft}
                        errors={errors}
                        onChange={changeOrConfirm}
                    />
                );
            case 'design':
                return (
                    <DesignStep
                        draft={draft}
                        errors={errors}
                        files={files}
                        lost={lost}
                        onChange={update}
                        onFilesChange={changeFiles}
                        onFocusKit={(key) =>
                            setFocusedRow({ kit: key, row: 0 })
                        }
                    />
                );
            case 'players':
                return (
                    <PlayersEditor
                        draft={draft}
                        errors={errors}
                        onChange={(key, entries) =>
                            setDraft((current) => ({
                                ...current,
                                entries: {
                                    ...current.entries,
                                    [key]: entries,
                                },
                            }))
                        }
                        onFocusRow={(key, index) =>
                            setFocusedRow({ kit: key, row: index })
                        }
                    />
                );
            case 'contact':
                return (
                    <ContactFields
                        contact={draft.contact}
                        errors={errors}
                        onChange={(contact) => update({ contact })}
                    />
                );
            case 'review':
                return renderReview();
        }
    };

    const renderReview = () => {
        if (firstInvalidStep(draft)) {
            return (
                <Alert severity="warning">
                    {t('customOrder.review.incomplete')}
                </Alert>
            );
        }
        return (
            <>
                {(lost.logo || lost.reference) && (
                    <Alert severity="warning">
                        {t('customOrder.file.addAgain')}
                    </Alert>
                )}
                <RepeatedNumberWarnings draft={draft} />
                <CustomOrderSummary
                    order={orderFromDraft(draft, files, templateName)}
                    name={draft.teamName.trim()}
                    onEdit={goTo}
                />
                <section className="custom-order__contact-review">
                    <div>
                        <h3>{t('contact-info')}</h3>
                        <Button
                            aria-label={`${t('edit')}: ${t('contact-info')}`}
                            onClick={() => goTo('contact')}
                        >
                            {t('edit')}
                        </Button>
                    </div>
                    <p>{draft.contact.fullName}</p>
                    <p>{draft.contact.phoneNumber}</p>
                    <p>{draft.contact.address}</p>
                    <p>
                        {draft.contact.zipCode} {draft.contact.city}
                    </p>
                </section>
                <Alert severity="info">{t('customOrder.review.note')}</Alert>
            </>
        );
    };

    return (
        <div className="custom-order__layout">
            <aside className="custom-order__preview">
                {kits.length > 1 && (
                    <div className="custom-order__kits">
                        {kits.map((key) => (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={key === kit}
                                onClick={() =>
                                    setFocusedRow({ kit: key, row: 0 })
                                }
                            >
                                {kitTitle(t, parseKitKey(key))}
                            </button>
                        ))}
                    </div>
                )}
                <div className="custom-order__preview-stage">
                    <JerseyPreview look={look} logo={files.logo} />
                </div>
            </aside>

            <form
                className="custom-order__form"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    if (step === 'review') void send();
                    else next();
                }}
            >
                <ol className="custom-order__progress">
                    {STEPS.map((name) => (
                        <li
                            key={name}
                            aria-current={name === step ? 'step' : undefined}
                            className={classNames({
                                done:
                                    STEPS.indexOf(name) <= STEPS.indexOf(step),
                            })}
                        >
                            <span className="custom-order__progress-label">
                                {t(`customOrder.steps.${name}`)}
                            </span>
                        </li>
                    ))}
                </ol>
                <h2 ref={heading} tabIndex={-1}>
                    {t(`customOrder.steps.${step}`)}
                </h2>

                {renderStep()}

                {failure && (
                    <Alert severity="error">
                        {t(`customOrder.failure.${failure}`)}
                    </Alert>
                )}

                <div className="custom-order__actions">
                    {step !== 'basics' && (
                        <Button
                            variant="outlined"
                            disabled={sending}
                            onClick={() => goTo(STEPS[STEPS.indexOf(step) - 1])}
                        >
                            {t('back')}
                        </Button>
                    )}
                    <Button
                        type="submit"
                        variant="contained"
                        className="custom-order__primary"
                        disabled={isLocked}
                        startIcon={
                            sending && (
                                <CircularProgress size={16} color="inherit" />
                            )
                        }
                    >
                        {t(
                            step === 'review'
                                ? 'customOrder.review.send'
                                : 'customOrder.next'
                        )}
                    </Button>
                </div>
            </form>

            <ConfirmModal
                isOpen={pending !== null}
                text={t('customOrder.confirm.discard')}
                hideNote
                onConfirm={() => {
                    pending?.apply();
                    setPending(null);
                }}
                onCancel={() => setPending(null)}
            />
        </div>
    );
};

export default CustomOrderWizard;
