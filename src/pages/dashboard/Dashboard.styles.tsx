import styled, { createGlobalStyle, css } from 'styled-components';
import { desktop, mobile, tablet } from '../../util/breakpoints';
import theme, { accentAlpha } from '../../styles/theme';
import {
    APP_HEADER_HEIGHT,
    DASHBOARD_COLUMN_GAP,
    ORDERS_LIST_WIDTH,
} from '../../util/layout';

const PAYMENTS_BAR_HEIGHT = 56;

export const PageScrollLock = createGlobalStyle`
  ${tablet(css`
    :root,
    :root body {
      overflow: hidden !important;
    }
  `)}
`;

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

    ${desktop(css`
      height: calc(100dvh - 100px);
      padding-top: 0;
      padding-bottom: 0;
      gap: 16px;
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

    .orders-pane {
      border-radius: 20px;

      &:focus-visible {
        outline: 2px solid ${accentAlpha(0.6)};
        outline-offset: -2px;
      }

      ${desktop(css`
        grid-area: orders;
        height: 100%;
        overflow-y: auto;
        margin: 0 -24px 0 -8px;
        padding: 4px 8px 16px;
      `)}
    }

    .empty-details {
      display: none;

      ${desktop(css`
        grid-area: details;
        height: calc(100% - 16px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        border: 2px dashed ${theme.SECONDARY_3};
        border-radius: 20px;
        color: ${theme.SECONDARY_2};
        font-size: 20px;
      `)}
    }

    .details {
      background-color: ${theme.SECONDARY_2};
      border-radius: 20px;
      border: 2px solid ${theme.PRIMARY_2};
      width: 100%;

      box-shadow: 0 4px 8px 0 ${theme.SHADOW};
      padding: 16px;
      margin-bottom: 16px;
      overflow: hidden;

      ${desktop(css`
        grid-area: details;
        height: calc(100% - 16px);
      `)}

      ${tablet(css`
        position: fixed;
        inset: ${APP_HEADER_HEIGHT}px 0 0;
        z-index: 900;
        margin: 0;
        border-radius: 0;
      `)}

      .order-payments__table button {
        scroll-margin-bottom: ${PAYMENTS_BAR_HEIGHT}px;
      }

      .order-payments__actions {
        z-index: 1;
        background-color: ${theme.SECONDARY_2};
      }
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

      ${desktop(css`
        display: grid;
        grid-template-areas: 'orders details';
        grid-template-columns: ${ORDERS_LIST_WIDTH}px minmax(0, 1fr);
        column-gap: ${DASHBOARD_COLUMN_GAP}px;
        align-items: start;
        flex: 1;
        min-height: 320px;
        grid-template-rows: minmax(0, 1fr);
      `)}
    }
  }
`;
