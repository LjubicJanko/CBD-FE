import styled, { createGlobalStyle, css } from 'styled-components';
import { desktop, mobile, tablet } from '../../util/breakpoints';
import theme from '../../styles/theme';
import {
    APP_HEADER_HEIGHT,
    DASHBOARD_COLUMN_GAP,
    ORDERS_LIST_WIDTH,
} from '../../util/layout';

const DETAILS_PADDING = 16;
const DETAILS_HEADER_HEIGHT = 64;
const DETAILS_WRAPPED_HEADER_HEIGHT = 104;
const PAYMENTS_BAR_HEIGHT = 56;

const scrollAreaFocusRing = css`
  &:focus-visible {
    outline: 2px solid ${theme.SECONDARY_1};
    outline-offset: -2px;
  }
`;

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
      ${scrollAreaFocusRing}
      ${desktop(css`
        grid-area: orders;
        height: 100%;
        overflow-y: auto;
        margin: 0 -24px 0 -8px;
        padding: 4px 8px 16px;
      `)}
    }

    .details {
      ${scrollAreaFocusRing}
      background-color: ${theme.SECONDARY_2};
      border-radius: 20px;
      border: 2px solid ${theme.PRIMARY_2};
      width: 100%;

      box-shadow: 0 4px 8px 0 ${theme.SHADOW};
      padding: ${DETAILS_PADDING}px;
      height: fit-content;
      margin-bottom: 16px;
      scroll-padding-top: ${DETAILS_HEADER_HEIGHT}px;

      ${desktop(css`
        grid-area: details;
        max-height: calc(100% - 16px);
        overflow-y: auto;
      `)}

      ${tablet(css`
        position: fixed;
        inset: ${APP_HEADER_HEIGHT}px 0 0;
        z-index: 900;
        height: auto;
        margin: 0;
        border-radius: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        scroll-padding-top: ${DETAILS_WRAPPED_HEADER_HEIGHT}px;
      `)}

      .order-details__header {
        position: sticky;
        top: -${DETAILS_PADDING}px;
        z-index: 2;
        margin: -${DETAILS_PADDING}px -${DETAILS_PADDING}px 0;
        padding: ${DETAILS_PADDING}px;
        background-color: ${theme.SECONDARY_2};

        button {
          scroll-margin-top: -${DETAILS_HEADER_HEIGHT}px;
          ${tablet(css`
            scroll-margin-top: -${DETAILS_WRAPPED_HEADER_HEIGHT}px;
          `)}
        }
      }

      .order-payments__table button {
        scroll-margin-bottom: ${PAYMENTS_BAR_HEIGHT}px;
      }

      .order-payments__actions {
        bottom: -${DETAILS_PADDING}px;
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
