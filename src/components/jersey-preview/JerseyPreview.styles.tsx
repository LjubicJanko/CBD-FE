import styled from 'styled-components';
import theme from '../../styles/theme';

export const PreviewContainer = styled.div`
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 12px;
    background: radial-gradient(
            circle at 50% 45%,
            ${theme.SURFACE_4},
            transparent 75%
        )
        ${theme.SURFACE_SOLID};

    .jersey-preview__stage {
        position: absolute;
        inset: 0;
        touch-action: pan-y;
        cursor: grab;

        &:active {
            cursor: grabbing;
        }

        &:focus-visible {
            outline: 3px solid ${theme.PRIMARY_2};
            outline-offset: -3px;
        }

        canvas {
            display: block;
            width: 100%;
            height: 100%;
        }
    }

    .jersey-preview__loader {
        position: absolute;
        top: calc(50% - 20px);
        left: calc(50% - 20px);
    }

    .jersey-preview__views {
        position: absolute;
        bottom: 8px;
        left: 0;
        right: 0;
        display: flex;
        justify-content: center;
        gap: 8px;

        button {
            color: ${theme.SECONDARY_1};
            background-color: ${theme.OVERLAY};
            border-radius: 20px;
            padding: 4px 18px;
            text-transform: none;

            &[aria-pressed='true'] {
                background-color: ${theme.PRIMARY_2};
                color: ${theme.PRIMARY_1};
                font-weight: 700;
            }
        }
    }

    .jersey-preview__drawings {
        position: absolute;
        inset: 8px;
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 8px;

        figure {
            margin: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            min-height: 0;
        }

        svg {
            flex: 1;
            min-height: 0;
            width: 100%;
        }

        figcaption {
            color: ${theme.SECONDARY_1};
            font-size: 13px;
        }
    }
`;
