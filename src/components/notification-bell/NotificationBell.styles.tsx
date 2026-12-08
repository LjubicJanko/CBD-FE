import styled from 'styled-components';
import theme from '../../styles/theme';

export const NotificationBellContainer = styled.div`
    position: relative;
    display: flex;
    align-items: center;

    .notification-bell__btn {
        color: ${theme.PRIMARY_2};
    }

    .notification-bell__badge {
        position: absolute;
        top: 2px;
        right: 0;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 9px;
        background-color: ${theme.PRIMARY_2};
        color: ${theme.PRIMARY_1};
        font-family: 'Afacad', serif;
        font-size: 11px;
        font-weight: 700;
        line-height: 18px;
        text-align: center;
        pointer-events: none;
    }
`;
