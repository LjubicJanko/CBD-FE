import styled from 'styled-components';
import theme from '../../../../styles/theme';

export const CustomerRequestContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
    border-radius: 8px;
    background-color: ${theme.PRIMARY_1};

    .customer-request__downloads {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        &:empty {
            display: none;
        }

        button {
            align-self: flex-start;
            color: ${theme.PRIMARY_2};
            border-color: ${theme.PRIMARY_2};
            text-transform: none;
        }
    }
`;
