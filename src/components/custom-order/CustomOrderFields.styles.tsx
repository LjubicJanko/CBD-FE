import styled from 'styled-components';
import theme from '../../styles/theme';

export const Fields = styled.div`
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;

    .MuiFormControlLabel-root {
        color: ${theme.SECONDARY_1};
        margin-right: 0;
    }

    .MuiCheckbox-root {
        color: ${theme.SECONDARY_2};

        &.Mui-checked {
            color: ${theme.PRIMARY_2};
        }
    }

    .field-error {
        color: ${theme.ERROR_TEXT};
    }
`;
