import { useId } from 'react';
import {
    estimateFontSize,
    FONT_FAMILY,
    layoutText,
    PANEL_HEIGHT,
    PANEL_WIDTH,
    Side,
} from '../../util/jersey/layout';
import {
    ARMHOLES,
    COLLAR,
    SLEEVES,
    TORSO,
    VIEW_BOX,
} from '../../util/jersey/outline';
import { JerseyLook } from '../../util/jersey/paintSheet';
import { Shape } from '../../util/jersey/templates';

export type JerseyDrawingProps = {
    look: JerseyLook;
    side: Side;
    label: string;
    logoUrl?: string | null;
    className?: string;
};

const paths = (shapes: Shape[]) =>
    shapes.map((shape, i) => <path key={i} d={shape.d} fill={shape.fill} />);

const JerseyDrawing = ({
    look,
    side,
    label,
    logoUrl,
    className,
}: JerseyDrawingProps) => {
    const id = useId().replace(/:/g, '');
    const { template, sport } = look;
    const sleeveless = sport === 'BASKETBALL';
    const sleeves =
        side === 'back' ? [...template.sleeves].reverse() : template.sleeves;

    return (
        <svg
            viewBox={VIEW_BOX}
            role="img"
            aria-label={label}
            className={className}
            data-template={template.key}
        >
            {!sleeveless &&
                SLEEVES.map((sleeve, i) => (
                    <g key={sleeve.d}>
                        <clipPath id={`${id}-sleeve-${i}`}>
                            <path d={sleeve.d} />
                        </clipPath>
                        <g clipPath={`url(#${id}-sleeve-${i})`}>
                            <path d={sleeve.d} fill={template.base} />
                            <svg
                                x={sleeve.x}
                                y={40}
                                width={sleeve.width}
                                height={235}
                                viewBox="0 0 380 220"
                                preserveAspectRatio="none"
                            >
                                {paths(sleeves[i])}
                            </svg>
                        </g>
                        <path d={sleeve.d} fill="none" stroke="#00000040" />
                    </g>
                ))}
            <clipPath id={`${id}-torso`}>
                <path d={TORSO[sport]} />
            </clipPath>
            <g clipPath={`url(#${id}-torso)`}>
                <rect
                    width={PANEL_WIDTH}
                    height={PANEL_HEIGHT + 10}
                    fill={template.base}
                />
                {paths(template[side])}
            </g>
            <path d={TORSO[sport]} fill="none" stroke="#00000040" />
            <path
                d={sleeveless ? `${COLLAR[sport]}${ARMHOLES}` : COLLAR[sport]}
                fill="none"
                stroke={template.trim}
                strokeWidth={16}
                strokeLinecap="round"
            />
            {layoutText(sport, side, look).map((item) => (
                <text
                    key={item.id}
                    x={item.x}
                    y={item.y}
                    textAnchor="middle"
                    fontFamily={FONT_FAMILY}
                    fontWeight={700}
                    fontSize={estimateFontSize(item)}
                    fill={template.ink}
                    stroke={template.inkOutline}
                    strokeWidth={estimateFontSize(item) * 0.09}
                    paintOrder="stroke"
                    strokeLinejoin="round"
                >
                    {item.text}
                </text>
            ))}
            {side === 'front' && logoUrl && (
                <image
                    href={logoUrl}
                    x={template.logo.x - template.logo.size / 2}
                    y={template.logo.y - template.logo.size / 2}
                    width={template.logo.size}
                    height={template.logo.size}
                />
            )}
        </svg>
    );
};

export default JerseyDrawing;
