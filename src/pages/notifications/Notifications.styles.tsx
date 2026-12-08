import styled from 'styled-components';
import theme from '../../styles/theme';

export const NotificationsPageContainer = styled.div`
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
    padding: 24px 16px;
    font-family: 'Afacad', serif;
    color: ${theme.SECONDARY_1};

    .notifications-page {
        &__title {
            margin: 0 0 16px;
            color: ${theme.PRIMARY_2};
        }

        &__toolbar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;

            .MuiButton-root {
                color: ${theme.PRIMARY_2};
                text-transform: none;
            }

            .MuiFormControlLabel-root {
                margin-right: auto;
                color: ${theme.SECONDARY_1};
            }
        }

        &__list {
            margin: 0;
            padding: 0;
            border: 1px solid ${theme.BORDER};
            border-radius: 12px;
            background-color: ${theme.SURFACE_2};
            overflow: hidden;
        }

        &__state {
            display: flex;
            justify-content: center;
            padding: 32px 16px;
            color: ${theme.SECONDARY_2};
        }

        &__pagination {
            display: flex;
            justify-content: center;
            margin-top: 16px;
        }
    }
`;
