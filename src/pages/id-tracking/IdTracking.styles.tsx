import styled, { css } from 'styled-components';
import { mobile, tablet } from '../../util/breakpoints';
import theme, { accentAlpha } from '../../styles/theme';

export const LoaderContainer = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
  justify-content: center;
  align-items: center;
`;

const tenantBrand = css`
  .tenant-brand {
    display: flex;
    align-items: center;
    gap: 20px;
    padding-bottom: 20px;
    border-bottom: 1px solid ${accentAlpha(0.2)};

    ${tablet(css`
      gap: 14px;
      padding-bottom: 16px;
    `)};

    &__logo {
      width: 72px;
      height: 72px;
      object-fit: contain;

      ${tablet(css`
        width: 56px;
        height: 56px;
      `)};
    }

    &__name {
      margin: 0;
      color: ${theme.PRIMARY_2};
      font-family: 'Afacad', serif;
      font-size: 36px;
      font-weight: 700;
      letter-spacing: 0.5px;
      line-height: 1.1;

      ${tablet(css`
        font-size: 28px;
      `)};
    }
  }
`;

export const IdTrackingContainer = styled.div`
  width: 100%;
  height: 100%;

  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 132px;
  gap: 50px;

  background-color: ${theme.PRIMARY_1};

  ${mobile(css`
    padding: 16px;
    gap: 52px;
    width: 100%;
    display: flex;
    align-items: center;
    padding-top: 200px;
  `)}

  ${tenantBrand}

  .id-tracking {
    &__title {
      font-family: 'Afacad', serif;
      font-size: 16px;
      font-weight: 400;
      text-align: center;
      text-underline-position: from-font;
      text-decoration-skip-ink: none;
      white-space: pre-wrap;
      color: ${theme.SECONDARY_2};
      padding: 0;
      max-width: 460px;

      ${mobile(css`
        font-size: 12px;
        white-space: unset;
      `)}
    }

    &__search-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 16px;
      width: 50%;

      ${mobile(css`
        width: 100%;
        gap: 10px;
        justify-content: flex-start;
      `)}

      .MuiInputBase-root {
        color: ${theme.SECONDARY_1};
        border-color: ${theme.SECONDARY_1};
        height: 41px;
      }

      .order-id-input {
        color: ${theme.SECONDARY_1};
        width: 100%;
      }

      .order-id-search-btn {
        width: 400px;
        background-color: ${theme.PRIMARY_2};
        color: ${theme.PRIMARY_1};
        font-size: 14px;
        ${mobile(css`
          width: 100%;
          font-size: 12px;
        `)}
      }
      .order-id-search-btn:disabled {
        background-color: ${theme.SECONDARY_2};
        color: ${theme.SECONDARY_3};
        opacity: 0.6;
      }
    }
  }
`;

export const IdTrackingDetailsContainer = styled.div`
  width: 100%;
  height: 100%;

  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 46px;

  background-color: ${theme.PRIMARY_1};

  ${mobile(css`
    padding: 16px;
    padding-top: 36px;
  `)}

  ${tenantBrand}

  .tenant-brand {
    margin-bottom: 24px;
  }

  .id-tracking-details {
    background-color: ${theme.PRIMARY_1};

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
        margin-bottom: 36px;
      `)}
    }

    &__stepper {
      width: 70%;
      display: flex;
      flex-direction: column;
      gap: 6px;

      ${mobile(css`
        width: 100%;
      `)}

      &--title {
        padding-left: 8px;
        color: ${theme.SECONDARY_1};
        font-size: 24px;
        font-weight: 700;
      }
      &--title-copy {
        color: ${theme.SECONDARY_1};
      }

      &--container {
        background-color: ${theme.SURFACE_4};
        padding: 12px;
        border-radius: 8px;

        .MuiStep-root {
          border-radius: 50%;
          height: 20px;
          width: 20px;
          background-color: ${theme.SECONDARY_2};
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
    }

    &__status-info {
      width: 70%;
      background-color: ${theme.SURFACE_4};
      margin-top: 10px;
      border-radius: 8px;

      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 60px 100px;
      gap: 12px;

      ${tablet(css`
        flex-direction: column;
        gap: 0;
      `)}

      ${mobile(css`
        width: 100%;
        padding: 60px 16px;
        margin-top: 15px;
      `)}

      img {
        margin-bottom: 50px;
        max-width: 50%;

        ${tablet(css`
          max-width: 100%;
        `)}
      }

      &--text {
        display: flex;
        flex-direction: column;
        text-align: center;
        gap: 14px;
        color: ${theme.SECONDARY_1};
        font-size: 16px;
        font-weight: 400;
        text-align: left;
        max-width: 50%;

        ${tablet(css`
          justify-content: center;
          align-items: center;
          text-align: center;
          max-width: unset;
        `)}

        .title {
          font-family: 'Afacad', serif;
          font-size: 22px;
          font-weight: 900;
          text-align: left;

          ${tablet(css`
            text-align: center;
          `)}
        }
      }
    }

    &__order-info,
    &__contact-info {
      width: 70%;
      margin-top: 30px;
      display: flex;
      flex-direction: column;
      gap: 12px;

      ${mobile(css`
        width: 100%;
      `)}

      &--title {
        padding-left: 8px;
        color: ${theme.SECONDARY_1};
        font-size: 12px;
        font-weight: 700;
      }

      &__container {
        border-radius: 8px;
        background-color: ${theme.SURFACE_4};
        padding: 70px;

        display: grid;
        grid-template-columns: repeat(4, 1fr);
        row-gap: 12px;
        justify-content: center;
        margin-bottom: 50px;
        max-width: 100%;

        &--description {
          grid-column: span 4;
          max-width: 100%;
          white-space: pre-line;
          overflow: auto;
          ${tablet(css`
            grid-column: span 2;
          `)}
        }

        &--link-btn {
          color: ${theme.SECONDARY_1};
          border-color: ${theme.PRIMARY_1};
        }

        ${tablet(css`
          padding: 24px;
          grid-template-columns: 1fr 1fr;
          grid-row-gap: 18px;
          grid-column-gap: 18px;
        `)}

        div {
          display: flex;
          gap: 4px;
          flex-direction: column;
        }

        p:first-child {
          color: ${theme.SECONDARY_2};
          font-size: 14px;
          font-weight: 500;
          white-space: nowrap;
        }
        p:last-child {
          color: ${theme.SECONDARY_1};
          font-size: 14px;
          font-weight: 700;
        }
      }
    }

    &__contact-info {
      margin-top: 0px;
      &__container {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
      }
    }

    &__execution {
      margin-bottom: 14px;
    }

    &__request {
      width: 70%;
      margin-bottom: 40px;
      display: flex;
      flex-direction: column;
      gap: 12px;

      ${mobile(css`
        width: 100%;
      `)}

      &--title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-left: 8px;
        color: ${theme.SECONDARY_1};
        font-size: 12px;
        font-weight: 700;
      }

      &__container {
        padding: 24px;
        border-radius: 8px;
        background-color: ${theme.SURFACE_4};

        ${mobile(css`
          padding: 16px 12px;
        `)}
      }
    }

    &__edit-btn {
      color: ${theme.PRIMARY_2} !important;
      margin-left: 8px;
    }

    &__edit-form {
      width: 70%;
      margin-top: 30px;
      display: flex;
      flex-direction: column;
      gap: 24px;
      background-color: ${theme.SURFACE_4};
      border-radius: 8px;
      padding: 32px;
      margin-bottom: 50px;

      ${mobile(css`
        width: 100%;
        padding: 16px;
      `)}

      &__header {
        display: flex;
        justify-content: space-between;
        align-items: center;

        &--title {
          color: ${theme.SECONDARY_1};
          font-size: 18px;
          font-weight: 700;
        }
      }

      &__section {
        display: flex;
        flex-direction: column;
        gap: 12px;

        &--title {
          color: ${theme.SECONDARY_2};
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
      }

      &__fields {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;

        ${mobile(css`
          grid-template-columns: 1fr;
        `)}

        .MuiOutlinedInput-root {
          border-radius: 10px;
          background-color: ${theme.SURFACE_2};

          .MuiOutlinedInput-notchedOutline {
            border-color: ${theme.BORDER_STRONG} !important;
          }

          &:hover .MuiOutlinedInput-notchedOutline {
            border-color: ${accentAlpha(0.5)} !important;
          }

          &.Mui-focused .MuiOutlinedInput-notchedOutline {
            border-color: ${theme.PRIMARY_2} !important;
            border-width: 1px !important;
          }
        }

        .MuiInputLabel-root {
          color: ${theme.SECONDARY_2} !important;

          &.Mui-focused {
            color: ${theme.PRIMARY_2} !important;
          }
        }
      }

      &__actions {
        display: flex;
        justify-content: flex-end;
        gap: 12px;

        &--cancel {
          color: ${theme.SECONDARY_1};
          border-color: ${theme.SECONDARY_2};
        }

        &--save {
          background-color: ${theme.PRIMARY_2};
          color: ${theme.PRIMARY_1};
          font-weight: 700;

          &:disabled {
            opacity: 0.5;
          }
        }
      }
    }
  }
`;
