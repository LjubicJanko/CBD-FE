import styled, { css } from 'styled-components';
import theme from '../../styles/theme';
import { mobile, tablet } from '../../util/breakpoints';

export const EditForm = styled.form`
    width: 70%;
    margin: 30px 0 50px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 32px;
    border-radius: 8px;
    background-color: ${theme.SURFACE_4};
    color: ${theme.SECONDARY_1};

    ${tablet(css`
        width: 100%;
    `)}

    ${mobile(css`
        padding: 16px 12px;
    `)}

    h2,
    h3 {
        margin: 0;
    }

    h2 {
        font-size: 18px;
    }

    .custom-order-edit {
        &__header,
        &__actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        &__header button {
            color: ${theme.SECONDARY_1};
        }

        &__actions {
            justify-content: flex-end;

            .MuiButton-outlined {
                color: ${theme.SECONDARY_1};
                border-color: ${theme.BORDER_STRONG};
            }

            .MuiButton-contained {
                background-color: ${theme.PRIMARY_2};
                color: ${theme.PRIMARY_1};

                &.Mui-disabled {
                    opacity: 0.5;
                }
            }
        }
    }
`;
