import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { CustomDesign, CustomOrder } from '../../types/CustomOrder';
import { countPieces, kitTitle } from '../../util/customOrder/draft';
import { findTemplate, neutralTemplate } from '../../util/jersey/templates';
import JerseyDrawing from '../jersey-drawing/JerseyDrawing.component';
import * as Styled from './CustomOrderSummary.styles';

export type SummarySection = 'basics' | 'kits' | 'design' | 'players';

export type CustomOrderSummaryProps = {
    order: CustomOrder;
    name: string;
    onEdit?: (section: SummarySection) => void;
};

const CustomOrderSummary = ({
    order,
    name,
    onEdit,
}: CustomOrderSummaryProps) => {
    const { t } = useTranslation();

    const templateName = (design: CustomDesign) =>
        findTemplate(design.templateKey)
            ? t(`customOrder.template.${design.templateKey}`)
            : design.templateName;

    const header = (titleKey: string, section: SummarySection) => (
        <div className="summary__header">
            <h3>{t(titleKey)}</h3>
            {onEdit && (
                <Button
                    aria-label={`${t('edit')}: ${t(titleKey)}`}
                    onClick={() => onEdit(section)}
                >
                    {t('edit')}
                </Button>
            )}
        </div>
    );

    const renderDrawings = (design: CustomDesign) => {
        const template =
            order.designType === 'TEMPLATE'
                ? findTemplate(design.templateKey)
                : neutralTemplate(order.sport);
        if (!template) return null;
        const look = {
            sport: order.sport,
            template,
            teamName: order.printTeamName ? name : '',
        };
        return (
            <div className="summary__drawings">
                {(['front', 'back'] as const).map((side) => (
                    <JerseyDrawing
                        key={side}
                        look={look}
                        side={side}
                        label={`${kitTitle(t, design)}, ${t(
                            `customOrder.preview.${side}`
                        )}`}
                    />
                ))}
            </div>
        );
    };

    return (
        <Styled.SummaryContainer className="summary">
            <section>
                {header('customOrder.steps.basics', 'basics')}
                <dl>
                    <dt>{t('customOrder.basics.sport')}</dt>
                    <dd>{t(`customOrder.sport.${order.sport}`)}</dd>
                    <dt>{t('customOrder.basics.itemType')}</dt>
                    <dd>{t(`customOrder.itemType.${order.itemType}`)}</dd>
                    <dt>{t('customOrder.basics.designType')}</dt>
                    <dd>{t(`customOrder.designType.${order.designType}`)}</dd>
                </dl>
            </section>

            <section>
                {header('customOrder.steps.kits', 'kits')}
                <ul className="summary__kits">
                    {order.designs.map((design) => (
                        <li key={`${design.variant}_${design.kitRole}`}>
                            <strong>{kitTitle(t, design)}</strong>
                            {order.designType === 'TEMPLATE' && (
                                <span>{templateName(design)}</span>
                            )}
                            {renderDrawings(design)}
                        </li>
                    ))}
                </ul>
            </section>

            <section>
                {header('customOrder.steps.design', 'design')}
                <dl>
                    <dt>{t('customOrder.design.teamName')}</dt>
                    <dd>{name}</dd>
                    <dt>{t('customOrder.design.printTeamName')}</dt>
                    <dd>
                        {t(
                            order.printTeamName
                                ? 'customOrder.yes'
                                : 'customOrder.no'
                        )}
                    </dd>
                    {order.designBrief && (
                        <>
                            <dt>{t('customOrder.design.brief')}</dt>
                            <dd className="summary__brief">
                                {order.designBrief}
                            </dd>
                        </>
                    )}
                    <dt>{t('customOrder.design.logo')}</dt>
                    <dd>
                        {t(
                            order.hasLogo
                                ? 'customOrder.added'
                                : 'customOrder.notAdded'
                        )}
                    </dd>
                    {order.designType === 'CUSTOM' && (
                        <>
                            <dt>{t('customOrder.design.reference')}</dt>
                            <dd>
                                {t(
                                    order.hasReference
                                        ? 'customOrder.added'
                                        : 'customOrder.notAdded'
                                )}
                            </dd>
                        </>
                    )}
                </dl>
            </section>

            <section>
                {header('customOrder.steps.players', 'players')}
                {order.designs.map((design) => (
                    <div
                        key={`${design.variant}_${design.kitRole}`}
                        className="summary__lines"
                    >
                        <strong>{kitTitle(t, design)}</strong>
                        <table>
                            <thead>
                                <tr>
                                    <th>{t('customOrder.players.name')}</th>
                                    <th>{t('customOrder.players.number')}</th>
                                    <th>{t('customOrder.players.size')}</th>
                                    <th>{t('customOrder.players.quantity')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {design.lines.map((line, i) => (
                                    <tr key={i}>
                                        <td>{line.playerName || '-'}</td>
                                        <td>{line.number || '-'}</td>
                                        <td>{line.size}</td>
                                        <td>{line.quantity}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p>
                            {t('customOrder.players.total', {
                                TOTAL: countPieces(design.lines),
                            })}
                        </p>
                    </div>
                ))}
            </section>
        </Styled.SummaryContainer>
    );
};

export default CustomOrderSummary;
