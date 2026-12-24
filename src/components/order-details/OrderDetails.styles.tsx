import styled, { css } from 'styled-components';
import { desktop, mobile, tablet } from '../../util/breakpoints';
import theme, { accentAlpha } from '../../styles/theme';

export const OrderDetailsContainer = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: ${theme.SECONDARY_2};

  [role='tabpanel'] > div {
    ${desktop(css`
      padding-top: 8px;
      padding-bottom: 0;
    `)}
  }

  .order-details {
    display: flex;

    &__header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-bottom: 16px;
      border-bottom: 1px solid ${theme.SECONDARY_1};

      ${tablet(css`
        flex-wrap: wrap;
      `)}

      &__close-btn {
        color: ${theme.SECONDARY_1};
        padding: 4px;
        width: auto !important;
      }

      &__tracking-id {
        display: flex;
        align-items: center;
        gap: 2px;
        color: ${theme.SECONDARY_1};
        font-weight: bold;
        font-size: 14px;
        white-space: nowrap;

        &--short {
          display: none;
        }

        ${tablet(css`
          &--full {
            display: none;
          }
          &--short {
            display: inline;
          }
        `)}

        button {
          color: ${theme.PRIMARY_2};
          width: auto !important;
        }
      }

      &__actions {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-left: auto;

        ${tablet(css`
          margin-left: 0;
          width: 100%;
          justify-content: flex-end;
        `)}

        &--btn {
          border-radius: 50%;
          color: ${theme.PRIMARY_1};
          background-color: ${theme.PRIMARY_2};
          margin: 0;
          padding: 4px;
          width: auto !important;
        }
      }
    }

    &__content {
      display: flex;
      flex-direction: column;
      gap: 16px;
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      margin: 0 -12px 0 -8px;
      padding: 16px 12px 0 8px;
      scrollbar-color: ${theme.PRIMARY_1} transparent;

      ${tablet(css`
        gap: 32px;
      `)}

      &::-webkit-scrollbar-track {
        background: transparent;
      }

      &::-webkit-scrollbar-thumb {
        background: ${theme.PRIMARY_1};
      }

      &:focus-visible {
        outline: 2px solid ${theme.PRIMARY_1};
      }

      > * {
        flex-shrink: 0;
      }
    }

    &__stepper-container {
      display: flex;
      flex-direction: column;
      gap: 16px;

      &__status {
        width: 300px;
        border-radius: 20px;
        background-color: ${theme.PRIMARY_2};
        font-family: 'Afacad', serif;
        font-size: 18px;
        font-weight: 900;
        text-align: center;
        color: ${theme.PRIMARY_1};
        padding: 12px;
        margin-bottom: 14px;

        ${mobile(css`
          width: 100%;
        `)}
      }

      svg {
        color: ${theme.SECONDARY_1};

        text {
          color: ${theme.PRIMARY_1};
          fill: ${theme.PRIMARY_1};
          font-size: 16px;
        }

        &.Mui-active {
          color: ${theme.PRIMARY_2};
        }

        &.Mui-completed {
          color: ${theme.PRIMARY_2};
        }
      }

      .MuiStepLabel-label {
        color: ${theme.SECONDARY_1};
      }

      .MuiStep-root {
        &.active {
          display: flex;
          justify-content: center;
          align-items: center;
          background: ${accentAlpha(0.3)};
          height: 40px;
          width: 40px;

          .step {
            background-color: ${theme.PRIMARY_2};
            border-radius: 50%;
            height: 24px;
            width: 24px;
          }
        }
      }

      &__stepper-mobile {
        .MuiStep-root {
          border-radius: 50%;
          height: 20px;
          width: 20px;
          background-color: ${theme.SECONDARY_1};
          padding: 0;

          &.active {
            display: flex;
            justify-content: center;
            align-items: center;
            background: ${accentAlpha(0.3)};
            height: 40px;
            width: 40px;

            .step {
              background-color: ${theme.PRIMARY_2};
              border-radius: 50%;
              height: 24px;
              width: 24px;
            }
          }
        }
      }

      &__buttons {
        width: 100%;
        display: flex;
        justify-content: flex-end;
        button {
          border-radius: 20px;
          color: ${theme.PRIMARY_1};
          background-color: ${theme.PRIMARY_2};
          gap: 4px;

          ${mobile(css`
            width: 100%;
          `)};
        }
      }
    }

    &__tabs-box {
      border-bottom: 1px solid ${theme.SECONDARY_1};

      button {
        color: ${theme.SECONDARY_1};
        text-transform: capitalize;

        &.Mui-selected {
          color: ${theme.PRIMARY_2};
        }
      }

      .MuiTabs-indicator {
        background-color: ${theme.PRIMARY_2};
        height: 2px;
      }
    }

    &__tab-select {
      width: 100% !important;
      border-radius: 10px;
      color: ${theme.SECONDARY_1} !important;
      font-weight: 600;

      .MuiOutlinedInput-notchedOutline {
        border-color: ${theme.PRIMARY_2} !important;
      }

      .MuiSvgIcon-root {
        color: ${theme.PRIMARY_2};
      }
    }
  }

  .execution-chip {
    width: fit-content;
    background-color: ${theme.WARNING};

    &--canceled {
      background-color: ${theme.ERROR};
      color: ${theme.SECONDARY_1};
    }

    ${mobile(css`
      align-self: center;
    `)}
  }

  button {
    width: fit-content;
    display: flex;
    align-self: flex-end;
  }
`;
