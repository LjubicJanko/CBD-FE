import styled from 'styled-components';
import theme from '../../styles/theme';

export const NotificationPanelContainer = styled.div`
    width: min(420px, calc(100vw - 24px));
    max-height: min(560px, calc(100vh - 100px));
    display: flex;
    flex-direction: column;
    background-color: ${theme.SURFACE_SOLID};
    color: ${theme.SECONDARY_1};
    font-family: 'Afacad', serif;

    .notification-panel {
        &__title {
            margin: 0;
            padding: 14px 16px;
            font-size: 18px;
            color: ${theme.PRIMARY_2};
            border-bottom: 1px solid ${theme.BORDER};
        }

        &__list {
            flex: 1;
            overflow-y: auto;
            margin: 0;
            padding: 0;
        }

        &__state {
            display: flex;
            justify-content: center;
            padding: 24px 16px;
            color: ${theme.SECONDARY_2};
        }

        &__footer {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 4px;
            padding: 8px;
            border-top: 1px solid ${theme.BORDER};

            .MuiButton-root {
                color: ${theme.PRIMARY_2};
                text-transform: none;
                font-size: 13px;
            }

            .MuiIconButton-root {
                margin-left: auto;
                color: ${theme.SECONDARY_2};
            }
        }
    }
`;
