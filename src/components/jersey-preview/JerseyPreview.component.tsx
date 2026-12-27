import { Button, CircularProgress } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { JerseyLook } from '../../util/jersey/paintSheet';
import JerseyDrawing from '../jersey-drawing/JerseyDrawing.component';
import type { JerseyScene } from './jerseyScene';
import * as Styled from './JerseyPreview.styles';

export type JerseyPreviewProps = {
    look: JerseyLook;
    logo?: File | null;
};

const KEY_TURN = 0.3;
const DRAG_TURN = 0.011;

const useObjectUrl = (file: File | null | undefined) => {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!file || !URL.createObjectURL) {
            setUrl(null);
            return;
        }
        const created = URL.createObjectURL(file);
        setUrl(created);
        return () => URL.revokeObjectURL(created);
    }, [file]);
    return url;
};

const useImage = (url: string | null) => {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    useEffect(() => {
        setImage(null);
        if (!url) return;
        let cancelled = false;
        const loading = new Image();
        loading.onload = () => {
            if (!cancelled) setImage(loading);
        };
        loading.src = url;
        return () => {
            cancelled = true;
        };
    }, [url]);
    return image;
};

const JerseyPreview = ({ look, logo }: JerseyPreviewProps) => {
    const { t } = useTranslation();
    const stage = useRef<HTMLDivElement>(null);
    const drag = useRef<number | null>(null);
    const [scene, setScene] = useState<JerseyScene | null>(null);
    const [failed, setFailed] = useState(false);
    const [facingFront, setFacingFront] = useState(true);
    const [fontsReady, setFontsReady] = useState(false);
    const logoUrl = useObjectUrl(logo);
    const logoImage = useImage(logoUrl);

    useEffect(() => {
        let cancelled = false;
        let created: JerseyScene | null = null;
        const container = stage.current;
        if (!container) return;
        import('./jerseyScene')
            .then(({ createJerseyScene }) =>
                createJerseyScene(container, {
                    onTurn: setFacingFront,
                    onLost: () => setFailed(true),
                    reducedMotion: window.matchMedia(
                        '(prefers-reduced-motion: reduce)'
                    ).matches,
                })
            )
            .then((result) => {
                if (cancelled) {
                    result.dispose();
                    return;
                }
                created = result;
                setScene(result);
            })
            .catch((error) => {
                console.error(error);
                if (!cancelled) setFailed(true);
            });
        return () => {
            cancelled = true;
            created?.dispose();
            setScene(null);
        };
    }, []);

    useEffect(() => {
        document.fonts
            ?.load("700 60px 'Afacad'")
            .then(() => setFontsReady(true))
            .catch(console.error);
    }, []);

    useEffect(() => {
        scene?.update(look, logoImage);
    }, [scene, look, logoImage, fontsReady]);

    const description = [
        t('customOrder.preview.label'),
        look.template.key === 'neutral'
            ? t('customOrder.preview.neutral')
            : t(`customOrder.template.${look.template.key}`),
        look.teamName,
        look.playerName,
        look.number,
    ]
        .filter(Boolean)
        .join(', ');

    if (failed) {
        return (
            <Styled.PreviewContainer className="jersey-preview jersey-preview--flat">
                <div className="jersey-preview__drawings">
                    {(['front', 'back'] as const).map((side) => (
                        <figure key={side}>
                            <JerseyDrawing
                                look={look}
                                side={side}
                                logoUrl={logoUrl}
                                label={`${description}, ${t(
                                    `customOrder.preview.${side}`
                                )}`}
                            />
                            <figcaption>
                                {t(`customOrder.preview.${side}`)}
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </Styled.PreviewContainer>
        );
    }

    return (
        <Styled.PreviewContainer className="jersey-preview">
            <div
                ref={stage}
                className="jersey-preview__stage"
                tabIndex={0}
                role="img"
                aria-label={`${description}. ${t('customOrder.preview.hint')}`}
                onKeyDown={(event) => {
                    const turns: Record<string, number> = {
                        ArrowLeft: -KEY_TURN,
                        ArrowRight: KEY_TURN,
                    };
                    if (!(event.key in turns)) return;
                    event.preventDefault();
                    scene?.rotate(turns[event.key]);
                }}
                onPointerDown={(event) => {
                    drag.current = event.clientX;
                    event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                    if (drag.current === null) return;
                    scene?.rotate((event.clientX - drag.current) * DRAG_TURN);
                    drag.current = event.clientX;
                }}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
            />
            {!scene && (
                <CircularProgress
                    className="jersey-preview__loader"
                    aria-label={t('customOrder.preview.loading')}
                />
            )}
            <div className="jersey-preview__views">
                <Button
                    aria-pressed={facingFront}
                    onClick={() => scene?.turnTo(0)}
                >
                    {t('customOrder.preview.front')}
                </Button>
                <Button
                    aria-pressed={!facingFront}
                    onClick={() => scene?.turnTo(Math.PI)}
                >
                    {t('customOrder.preview.back')}
                </Button>
            </div>
        </Styled.PreviewContainer>
    );
};

export default JerseyPreview;
