import styled, { css } from 'styled-components';
import theme from '../../styles/theme';
import { desktop, mobile, tablet } from '../../util/breakpoints';
import { DASHBOARD_COLUMN_GAP, ORDERS_LIST_WIDTH } from '../../util/layout';

export const Container = styled.div`
  display: grid;

  width: 100%;

  justify-content: space-between;

  align-items: center;

  grid-template-areas:
    'filter total search create'
    'deadline deadline active-filters active-filters'
    'pagination pagination active-filters active-filters';

  row-gap: 20px;

  ${desktop(css`
    row-gap: 12px;
    grid-template-areas:
      'filter . search create'
      'deadline . active-filters active-filters'
      'pagination . active-filters active-filters';
    grid-template-columns:
      ${ORDERS_LIST_WIDTH}px ${DASHBOARD_COLUMN_GAP}px minmax(0, 1fr)
      auto;
    column-gap: 0;
  `)}

  ${tablet(css`
    grid-template-areas:
      'filter total'
      'search create'
      'deadline deadline'
      'pagination active-filters';
    grid-template-columns: 1fr 1fr;
    column-gap: 16px;
    row-gap: 8px;
  `)}

  ${mobile(css`
    grid-template-areas:
      'filter create'
      'deadline deadline'
      'active-filters active-filters'
      'search search'
      'pagination pagination'
      'total total';

  `)}
	

  .dashboard-header {
    &__filter {
      grid-area: filter;

      border-radius: 20px;
      background-color: ${theme.PRIMARY_2};
      color: ${theme.PRIMARY_1};
      align-items: end;

      ${tablet(css`
        width: fit-content;
      `)}

      ${mobile(css`
        width: 100%;
      `)}

      ${desktop(css`
        justify-self: start;
      `)}
    }

    &__total {
      grid-area: total;

      color: ${theme.PRIMARY_2};
      font-size: 24px;
      text-transform: uppercase;
      align-items: end;
      text-align: right;

      ${tablet(css`
        text-align: left;
      `)}

      ${mobile(css`
        width: 100%;
        text-align: center;
      `)}

      ${desktop(css`
        grid-area: filter;
        justify-self: end;
      `)}
    }

    &__search {
      grid-area: search;
			display: flex;
      ${tablet(css`
        align-items: start;
        justify-content: left;
      `)}
    }

    &__create {
      grid-area: create;

      display: flex;
      justify-content: end;
      width: 100%;

      ${tablet(css`
        justify-content: left;
      `)}

      ${desktop(css`
        justify-self: end;
        width: auto;
        margin-left: 16px;
      `)}

      &--btn {
        color: ${theme.PRIMARY_1};
        background-color: ${theme.PRIMARY_2};
        border-radius: 20px;
        width: fit-content;
        ${mobile(css`
          width: 100%;
        `)}
      }
    }

    &__deadline {
      grid-area: deadline;
      justify-self: start;

      border: 2px solid ${theme.PRIMARY_2};
      border-radius: 20px;
      color: ${theme.PRIMARY_2};
      text-transform: none;

      ${mobile(css`
        width: 100%;
      `)}

      &[aria-pressed='true'] {
        background-color: ${theme.PRIMARY_2};
        color: ${theme.PRIMARY_1};
      }

      &[aria-pressed='true']:hover {
        background-color: ${theme.PRIMARY_2_HOVER};
      }

      &.Mui-disabled {
        border-color: ${theme.SECONDARY_2};
        color: ${theme.SECONDARY_2};
      }
    }

    &__pagination {
      grid-area: pagination;

      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;

      ${mobile(css`
        justify-content: center;
      `)}

      ${desktop(css`
        justify-content: center;
        min-width: 0;
      `)}

      &__per-page {
        display: flex;
        align-items: center;
        gap: 8px;
        color: ${theme.PRIMARY_2};

        .MuiSelect-select,
        .MuiSelect-icon {
          color: ${theme.PRIMARY_2};
        }

        .MuiOutlinedInput-notchedOutline {
          border-color: ${theme.PRIMARY_2};
        }
      }

      button {
        color: ${theme.PRIMARY_2};
        &.Mui-selected {
          background-color: ${theme.PRIMARY_2};
          color: ${theme.PRIMARY_1};
        }
      }
    }

    &__active-filters {
      grid-area: active-filters;

      display: flex;
      gap: 14px;

      ${tablet(css`
        justify-content: left;
        flex-wrap: wrap;
      `)}

      ${mobile(css`
        display: none;
      `)}

      ${desktop(css`
        flex-wrap: wrap;
        min-width: 0;
      `)}

      &--chip {
        color: ${theme.PRIMARY_2};
        border: 2px solid ${theme.PRIMARY_2};
        border-radius: 20px;
        padding: 8px 12px;
        white-space: nowrap;
        text-transform: lowercase;
      }

      &--removable {
        display: flex;
        align-items: center;
        gap: 4px;
        padding-right: 4px;

        button {
          color: ${theme.PRIMARY_2};
          padding: 2px;
        }
      }
    }
  }
`;
