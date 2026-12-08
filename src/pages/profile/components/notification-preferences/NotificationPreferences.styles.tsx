import styled, { css } from 'styled-components';
import theme from '../../../../styles/theme';
import { mobile, tablet } from '../../../../util/breakpoints';

export const NotificationPreferencesContainer = styled.section`
    width: 100%;
    max-width: 500px;
    margin-top: 24px;
    padding: 32px;
    border-radius: 12px;
    background-color: ${theme.SURFACE_2};
    border: 1px solid ${theme.BORDER};

    ${tablet(css`
        max-width: 100%;
    `)}

    ${mobile(css`
        padding: 20px;
    `)}

    h3 {
        margin: 0 0 16px 0;
        color: ${theme.PRIMARY_2};
        font-size: 20px;
        font-weight: 700;
    }

    .notification-preferences__option {
        display: flex;
        margin: 0;
        color: ${theme.SECONDARY_1};
    }
`;
