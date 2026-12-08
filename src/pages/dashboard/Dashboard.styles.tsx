import styled, { css } from 'styled-components';
import { desktop, mobile, tablet } from '../../util/breakpoints';
import theme from '../../styles/theme';
import { DASHBOARD_COLUMN_GAP, ORDERS_LIST_WIDTH } from '../../util/layout';

export const DashboardContainer = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;

  &.dashboard-page {
    padding: 16px;
    padding-left: 32px;
    padding-right: 32px;
    gap: 32px;

    ${mobile(css`
      padding: 16px;
    `)}

    .loader-wrapper {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background-color: ${theme.OVERLAY};
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 9999;
    }

    .search {
      height: 40px;
      display: flex;
      justify-self: end;
      padding: 2px 4px;
      display: 'flex';
      align-items: 'center';
      width: 400px;
      ${tablet(css`
        width: 100%;
      `)}
      ${desktop(css`
        width: 100%;
        max-width: 400px;
      `)}

      .input-base {
        margin-left: 1px;
        flex: 1;
      }
      .icon-button {
        padding: 10px;
      }
    }

    .orders {
      display: flex;
      flex-direction: column;
      gap: 32px;
      padding: 8px;
    }

    .details {
      ${tablet(css`
        position: absolute;
        left: 0;
        top: 80px;
      `)}
      background-color: ${theme.SECONDARY_2};
      border-radius: 20px;
      border: 2px solid ${theme.PRIMARY_2};
      width: 100%;

      box-shadow: 0 4px 8px 0 ${theme.SHADOW};
      padding: 16px;
      padding-bottom: 16px;
      height: fit-content;
      margin-bottom: 16px;

      ${desktop(css`
        grid-area: details;
      `)}
    }
  }

  .dashboard-page {
    display: flex;
    flex-direction: column;

    &__body {
      display: flex;
      justify-content: space-between;
      gap: 64px;

      ${tablet(css`
        flex-direction: column;
        gap: 64px;
      `)}

      /* Same columns as the dashboard header. The details column stays
         reserved even when no order is selected. */
      ${desktop(css`
        display: grid;
        grid-template-areas: 'orders details';
        grid-template-columns: ${ORDERS_LIST_WIDTH}px minmax(0, 1fr);
        column-gap: ${DASHBOARD_COLUMN_GAP}px;
        align-items: start;
      `)}
    }
  }
`;
