import styled from 'styled-components';
import theme from '../../styles/theme';

export const PlayersEditorContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-width: 0;

    .MuiSwitch-switchBase.Mui-checked {
        color: ${theme.PRIMARY_2};

        & + .MuiSwitch-track {
            background-color: ${theme.PRIMARY_2};
        }
    }

    .MuiNativeSelect-icon {
        color: ${theme.SECONDARY_1};
    }

    .players {
        &__kit {
            display: flex;
            flex-direction: column;
            gap: 12px;
            min-width: 0;

            h3 {
                margin: 0;
                color: ${theme.PRIMARY_2};
                font-size: 18px;
            }

            .MuiFormControlLabel-root {
                color: ${theme.SECONDARY_1};
            }
        }

        &__row {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 62px 86px 40px;
            gap: 8px;
            align-items: center;

            .field-error {
                grid-column: 1 / -1;
            }

            .MuiIconButton-root {
                color: ${theme.SECONDARY_2};
            }

            select option {
                background-color: ${theme.SURFACE_SOLID};
            }

            select {
                padding-left: 10px;
            }
        }

        &__add,
        &__copy {
            align-self: flex-start;
            color: ${theme.PRIMARY_2};
            border-color: ${theme.PRIMARY_2};
            text-transform: none;
        }

        &__quantities {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
            gap: 14px 8px;
            padding-top: 6px;
        }

        &__total {
            color: ${theme.SECONDARY_2};
        }
    }

    .field-error {
        color: ${theme.ERROR_TEXT};
        font-size: 13px;
    }
`;
