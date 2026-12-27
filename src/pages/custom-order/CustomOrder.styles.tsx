import styled, { css } from 'styled-components';
import theme, { accentAlpha } from '../../styles/theme';
import { tablet } from '../../util/breakpoints';

export const CustomOrderContainer = styled.div`
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 24px;
    color: ${theme.SECONDARY_1};

    ${tablet(css`
        padding: 8px 12px 24px;
    `)}

    .custom-order {
        &__loader {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 200px;
        }

        &__brand {
            display: flex;
            align-items: center;
            gap: 14px;
            margin-bottom: 16px;

            img {
                width: 56px;
                height: 56px;
                object-fit: contain;
            }

            h1 {
                margin: 0;
                color: ${theme.PRIMARY_2};
                font-size: 30px;
                overflow-wrap: anywhere;
            }

            ${tablet(css`
                margin-bottom: 8px;

                img {
                    width: 36px;
                    height: 36px;
                }

                h1 {
                    font-size: 22px;
                }
            `)}
        }

        &__layout {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(0, 520px);
            gap: 24px;
            align-items: start;

            ${tablet(css`
                grid-template-columns: minmax(0, 1fr);
                gap: 12px;
            `)}
        }

        &__preview {
            position: sticky;
            top: 108px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            height: min(calc(100vh - 210px), 640px);
            min-height: 360px;
            min-width: 0;

            ${tablet(css`
                top: 80px;
                z-index: 5;
                height: 40vh;
                min-height: 220px;
                background-color: ${theme.PRIMARY_1};
                padding-bottom: 4px;
            `)}
        }

        &__preview-stage {
            flex: 1;
            min-height: 0;
        }

        &__kits {
            display: flex;
            gap: 6px;
            overflow-x: auto;
            flex-shrink: 0;

            button {
                flex-shrink: 0;
                border: 1px solid ${theme.BORDER_STRONG};
                border-radius: 20px;
                padding: 4px 12px;
                background: transparent;
                color: ${theme.SECONDARY_1};
                font: inherit;
                font-size: 13px;
                cursor: pointer;

                &[aria-pressed='true'] {
                    border-color: ${theme.PRIMARY_2};
                    color: ${theme.PRIMARY_2};
                    font-weight: 700;
                }
            }
        }

        &__form {
            display: flex;
            flex-direction: column;
            gap: 20px;
            min-width: 0;
            padding: 24px;
            border-radius: 12px;
            background-color: ${theme.SURFACE_2};

            ${tablet(css`
                padding: 16px 12px;
            `)}

            input,
            textarea,
            fieldset,
            button {
                scroll-margin-top: calc(40vh + 100px);
            }

            h2 {
                margin: 0;
                font-size: 22px;

                &:focus {
                    outline: none;
                }
            }
        }

        &__progress {
            display: flex;
            gap: 6px;
            margin: 0;
            padding: 0;
            list-style: none;

            li {
                flex: 1;
                height: 4px;
                border-radius: 2px;
                background-color: ${theme.BORDER_STRONG};

                &.done {
                    background-color: ${theme.PRIMARY_2};
                }
            }
        }

        &__progress-label {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
        }

        &__actions {
            display: flex;
            justify-content: flex-end;
            gap: 12px;

            .MuiButton-outlined {
                color: ${theme.SECONDARY_1};
                border-color: ${theme.BORDER_STRONG};
            }
        }

        &__primary {
            background-color: ${theme.PRIMARY_2};
            color: ${theme.PRIMARY_1};
            font-weight: 700;
            padding: 8px 28px;

            &:hover {
                background-color: ${theme.PRIMARY_2_HOVER};
            }

            &.Mui-disabled {
                background-color: ${theme.PRIMARY_2};
                color: ${theme.PRIMARY_1};
                opacity: 0.5;
            }
        }

        &__contact-review {
            display: flex;
            flex-direction: column;
            gap: 4px;
            overflow-wrap: anywhere;

            div {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            h3 {
                margin: 0;
                font-size: 16px;
                color: ${theme.PRIMARY_2};
            }

            button {
                color: ${theme.PRIMARY_2};
                text-transform: none;
            }
        }

        &__success {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
            max-width: 520px;
            margin: 24px auto;
            padding: 32px 16px;
            text-align: center;
            border-radius: 12px;
            background-color: ${theme.SURFACE_2};

            h2 {
                margin: 0;

                &:focus {
                    outline: none;
                }
            }
        }

        &__success-icon {
            font-size: 64px;
            color: ${theme.PRIMARY_2};
        }

        &__tracking-id {
            padding: 8px 20px;
            border: 1px dashed ${theme.PRIMARY_2};
            border-radius: 8px;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: 2px;
            overflow-wrap: anywhere;
        }

        &__success-copy {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 8px;

            button {
                color: ${theme.PRIMARY_2};
                border-color: ${theme.PRIMARY_2};
            }
        }
    }

    .MuiSwitch-switchBase.Mui-checked {
        color: ${theme.PRIMARY_2};

        & + .MuiSwitch-track {
            background-color: ${theme.PRIMARY_2};
        }
    }

    fieldset.choices,
    fieldset.kits__kit {
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
    }

    .choices > legend,
    .kits__kit > legend {
        padding: 0;
        margin-bottom: 8px;
        font-weight: 700;
    }

    .field-error {
        display: block;
        color: ${theme.ERROR_TEXT};
        font-size: 13px;
    }

    .choices {
        &__grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
        }

        &__item {
            position: relative;
            display: flex;
            min-width: 0;

            input {
                position: absolute;
                opacity: 0;
                width: 100%;
                height: 100%;
                margin: 0;
                cursor: pointer;
            }

            input:checked + .choices__card {
                border-color: ${theme.PRIMARY_2};
                background-color: ${accentAlpha(0.1)};
            }

            input:focus-visible + .choices__card {
                outline: 3px solid ${theme.PRIMARY_2};
                outline-offset: 2px;
            }
        }

        &__card {
            pointer-events: none;
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            min-height: 56px;
            padding: 10px;
            text-align: center;
            border: 2px solid ${theme.BORDER_STRONG};
            border-radius: 10px;
        }

        &__label {
            font-weight: 700;
        }

        &__description {
            font-size: 13px;
            color: ${theme.SECONDARY_2};
        }

        &--templates {
            svg {
                width: 100%;
                max-width: 130px;
                height: 130px;
            }

            .choices__card > span:first-child {
                width: 100%;
                display: flex;
                justify-content: center;
            }
        }
    }

    .choices + .choices,
    .choices + .details-fields {
        margin-top: 4px;
    }

    .design,
    .kits {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .kits {
        &__kit {
            p {
                color: ${theme.SECONDARY_2};
                font-size: 13px;
            }

            .MuiCheckbox-root {
                color: ${theme.SECONDARY_2};

                &.Mui-checked {
                    color: ${theme.PRIMARY_2};
                }

                &.Mui-disabled {
                    opacity: 0.6;
                }
            }

            .MuiFormControlLabel-label {
                color: ${theme.SECONDARY_1};
            }
        }

        &__roles {
            display: flex;
            flex-wrap: wrap;
            gap: 4px 16px;
        }
    }

    .design__files {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .design__files-hint {
        font-size: 13px;
        color: ${theme.SECONDARY_2};
    }

    .file-field {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;

        .MuiButton-root {
            color: ${theme.PRIMARY_2};
            border-color: ${theme.PRIMARY_2};
            text-transform: none;
        }

        &__input {
            position: absolute;
            width: 1px;
            height: 1px;
            opacity: 0;
        }

        &__name {
            overflow-wrap: anywhere;
        }

        &__lost {
            color: ${theme.WARNING};
            font-size: 13px;
        }
    }

    .MuiButton-outlined:focus-within {
        outline: 3px solid ${theme.PRIMARY_2};
    }
`;
