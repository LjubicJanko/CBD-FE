import { useTranslation } from 'react-i18next';
import DetailsFields from '../../components/custom-order/DetailsFields.component';
import JerseyDrawing from '../../components/jersey-drawing/JerseyDrawing.component';
import {
    activeKits,
    Draft,
    KitKey,
    kitTitle,
    parseKitKey,
} from '../../util/customOrder/draft';
import { CustomOrderFiles } from '../../util/customOrder/payload';
import { FieldErrors } from '../../util/customOrder/validation';
import { templatesFor } from '../../util/jersey/templates';
import ChoiceGroup from './ChoiceGroup.component';
import FileField from './FileField.component';

export type DesignStepProps = {
    draft: Draft;
    errors: FieldErrors;
    files: CustomOrderFiles;
    lost: { logo: boolean; reference: boolean };
    onChange: (changes: Partial<Draft>) => void;
    onFilesChange: (changes: CustomOrderFiles) => void;
    onFocusKit: (key: KitKey) => void;
};

const DesignStep = ({
    draft,
    errors,
    files,
    lost,
    onChange,
    onFilesChange,
    onFocusKit,
}: DesignStepProps) => {
    const { t } = useTranslation();
    const sport = draft.sport ?? 'FOOTBALL';

    return (
        <div className="design">
            {draft.designType === 'TEMPLATE' &&
                activeKits(draft).map((key) => {
                    const kit = parseKitKey(key);
                    const { kitRole } = kit;
                    return (
                        <ChoiceGroup
                            key={key}
                            name={`template.${key}`}
                            className="choices--templates"
                            legend={kitTitle(t, kit)}
                            value={draft.templates[key]}
                            errorKey={errors[`template.${key}`]}
                            choices={templatesFor(sport, kitRole).map(
                                (template) => {
                                    const label = t(
                                        `customOrder.template.${template.key}`
                                    );
                                    return {
                                        value: template.key,
                                        label,
                                        visual: (
                                            <span aria-hidden="true">
                                                <JerseyDrawing
                                                    look={{ sport, template }}
                                                    side="front"
                                                    label={label}
                                                />
                                            </span>
                                        ),
                                    };
                                }
                            )}
                            onChange={(templateKey) => {
                                onFocusKit(key);
                                onChange({
                                    templates: {
                                        ...draft.templates,
                                        [key]: templateKey,
                                    },
                                });
                            }}
                        />
                    );
                })}
            <DetailsFields draft={draft} errors={errors} onChange={onChange} />
            <div className="design__files">
                <p className="design__files-hint">
                    {t('customOrder.file.hint')}
                </p>
                <FileField
                    label={t('customOrder.design.logo')}
                    file={files.logo ?? null}
                    lost={lost.logo}
                    onChange={(logo) => onFilesChange({ logo })}
                />
                {draft.designType === 'CUSTOM' && (
                    <FileField
                        label={t('customOrder.design.reference')}
                        file={files.reference ?? null}
                        lost={lost.reference}
                        onChange={(reference) => onFilesChange({ reference })}
                    />
                )}
            </div>
        </div>
    );
};

export default DesignStep;
