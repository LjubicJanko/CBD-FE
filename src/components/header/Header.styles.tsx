import styled, { css } from 'styled-components';
import { mobile } from '../../util/breakpoints';
import theme, { accentAlpha } from '../../styles/theme';
import { CONTENT_MAX_WIDTH } from '../../util/layout';

/* The header background spans the whole window; its content sits in this
   inner box, capped to the same width as the page content below. */
const headerInner = css`
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  max-width: ${CONTENT_MAX_WIDTH}px;
  height: 100%;
  margin: 0 auto;
`;

export const HeaderContainer = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  font-family: 'Afacad', serif;
  height: 80px;
  background-color: ${theme.PRIMARY_1};
  box-shadow: 0px 2px 6px 2px ${theme.SHADOW};

  .header__inner {
    ${headerInner}
    justify-content: center;
  }

  .header__right {
    position: absolute;
    right: 20px;
    display: flex;
    align-items: center;
    gap: 4px;

    ${mobile(css`
      right: 16px;
      gap: 2px;
    `)}
  }

  .header__menu-btn {
    color: ${theme.PRIMARY_2};
  }

  .logo {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
    filter: brightness(0) saturate(100%) invert(89%) sepia(47%) saturate(587%) hue-rotate(19deg) brightness(104%) contrast(104%);
    object-fit: contain;
    max-height: 50px;
  }

  .logo--tenant {
    filter: none;
  }

  .header__tenant {
    position: absolute;
    left: 20px;
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 280px;

    ${mobile(css`
      max-width: 140px;
      left: 16px;
    `)}

    &__name {
      font-size: 14px;
      font-weight: 700;
      color: ${theme.PRIMARY_2};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &__select {
      min-width: 160px;

      ${mobile(css`
        min-width: 120px;
      `)}

      .MuiSelect-select {
        color: ${theme.PRIMARY_2};
        font-weight: 700;
        font-size: 14px;
        padding: 6px 32px 6px 12px;
      }

      .MuiOutlinedInput-notchedOutline {
        border-color: ${accentAlpha(0.25)} !important;
      }

      &:hover .MuiOutlinedInput-notchedOutline {
        border-color: ${accentAlpha(0.5)} !important;
      }

      &.Mui-focused .MuiOutlinedInput-notchedOutline {
        border-color: ${theme.PRIMARY_2} !important;
        border-width: 1px !important;
      }

      .MuiSelect-icon {
        color: ${theme.PRIMARY_2};
      }
    }
  }
`;

export const PublicHeaderContainer = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  width: 100%;
  height: 80px;
  background-color: ${theme.PRIMARY_1};
  box-shadow: 0px 2px 6px 2px ${theme.SHADOW};
  font-family: 'Afacad', serif;

  .public-header__inner {
    ${headerInner}
    padding: 0 20px;

    ${mobile(css`
      padding: 0 16px;
    `)}
  }

  .logo {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
    filter: brightness(0) saturate(100%) invert(89%) sepia(47%) saturate(587%) hue-rotate(19deg) brightness(104%) contrast(104%);
  }

  .public-header {
    &__with-back-btn {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 8px;

      &--btn {
        color: ${theme.PRIMARY_2};
        width: 24px;
        padding: 0;
      }
      &--title {
        font-size: 14px;
        font-weight: 700;
        color: ${theme.PRIMARY_2};
        margin-left: auto;
        margin-right: auto;
      }
    }

    &__home {
      display: flex;
      align-items: center;
      width: 100%;
      gap: 8px;

      &__login-btn {
        white-space: nowrap;
        background-color: ${theme.PRIMARY_2};
        color: ${theme.PRIMARY_1};
        font-size: 14px;
        font-weight: 700;
        margin-left: auto;
      }
    }
  }
`;
