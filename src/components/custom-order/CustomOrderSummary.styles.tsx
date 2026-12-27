import styled from 'styled-components';
import theme from '../../styles/theme';

export const SummaryContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
    color: ${theme.SECONDARY_1};

    section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding-bottom: 16px;
        border-bottom: 1px solid ${theme.BORDER_STRONG};
    }

    h3 {
        margin: 0;
        font-size: 16px;
        color: ${theme.PRIMARY_2};
    }

    dl {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
        gap: 6px 12px;
        margin: 0;
    }

    dt {
        color: ${theme.SECONDARY_2};
    }

    dd {
        margin: 0;
        font-weight: 700;
        overflow-wrap: anywhere;
    }

    table {
        width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
        font-size: 14px;
    }

    th,
    td {
        text-align: left;
        padding: 4px 4px 4px 0;
        overflow-wrap: anywhere;
    }

    th {
        color: ${theme.SECONDARY_2};
        font-weight: 500;
        font-size: 12px;
    }

    th:first-child {
        width: 40%;
    }

    .summary {
        &__header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;

            button {
                width: auto;
                color: ${theme.PRIMARY_2};
                text-transform: none;
            }
        }

        &__kits {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin: 0;
            padding: 0;
            list-style: none;

            li {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
        }

        &__drawings {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 150px));
            gap: 12px;
        }

        &__brief {
            white-space: pre-line;
        }

        &__lines {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
    }
`;
