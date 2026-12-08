import styled from 'styled-components';
import theme from '../../styles/theme';

export const NotificationItemContainer = styled.li`
    display: flex;
    align-items: flex-start;
    gap: 4px;
    padding: 10px 8px 10px 12px;
    border-bottom: 1px solid ${theme.BORDER};
    list-style: none;
    font-family: 'Afacad', serif;
    color: ${theme.SECONDARY_1};

    &.notification-item--unread {
        background-color: ${theme.ACCENT_SOFT};
        box-shadow: inset 3px 0 0 ${theme.PRIMARY_2};
    }

    .notification-item {
        &__content {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        &__phone {
            font-size: 13px;
            color: ${theme.SECONDARY_2};

            &--link {
                display: inline-block;
                padding: 6px 0;
                text-decoration: underline;

                &:focus-visible {
                    outline: 2px solid ${theme.PRIMARY_2};
                    outline-offset: 2px;
                }
            }
        }

        &__main {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 0;
            border: none;
            background: none;
            color: inherit;
            font: inherit;
            text-align: left;
            cursor: pointer;
        }

        &__message {
            font-size: 15px;
            overflow-wrap: anywhere;
        }

        &--unread &__message {
            font-weight: 700;
        }

        &__meta {
            display: flex;
            flex-wrap: wrap;
            gap: 4px 12px;
            font-size: 13px;
            color: ${theme.SECONDARY_2};
        }

        &__actions {
            display: flex;
            flex-shrink: 0;

            .MuiIconButton-root {
                color: ${theme.SECONDARY_2};
            }
        }
    }
`;
