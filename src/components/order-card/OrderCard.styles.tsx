import styled, { css } from 'styled-components';
import theme from '../../styles/theme';
import { Chip } from '@mui/material';
import { mobile } from '../../util/breakpoints';
import { ORDERS_LIST_WIDTH } from '../../util/layout';

export const OrderCardContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 16px;
  gap: 8px;
  border-radius: 8px;
  background-color: ${theme.SECONDARY_3};
  box-shadow: ${theme.SHADOW} 0px 4px 6px;
  transition: transform 0.2s, box-shadow 0.2s;
  cursor: pointer;

  width: ${ORDERS_LIST_WIDTH}px;
  min-height: 215px;

  ${mobile(css`
    width: 100%;
  `)}

  &:hover {
    transform: translateY(-2px);
    box-shadow: ${theme.SHADOW_STRONG} 0px 6px 8px;
  }

  &.order-card--paused {
    background-color: ${theme.WARNING_SOFT};
  }

  &.order-card--selected {
    border: 2px solid ${theme.PRIMARY_2};
    box-shadow: inset ${theme.SHADOW} 0px 4px 6px;
  }

  &.order-card--extension {
    border-left: 3px solid ${theme.PRIMARY_2};
  }
`;

export const Header = styled.div`
  display: flex;
  width: 100%;
  justify-content: space-between;
`;

export const StatusChip = styled(Chip)<{ $backgroundColor: string }>`
  && {
    background-color: ${({ $backgroundColor }) => $backgroundColor};
    color: ${theme.SECONDARY_1};
    font-size: 0.85rem;
    font-weight: bold;
  }
`;

export const Title = styled.h2`
  font-size: 24px;
  color: ${theme.SECONDARY_1};
  margin: 0;
`;

export const Description = styled.h3`
  font-size: 16px;
  color: ${theme.SECONDARY_1};
  margin: 0;
  overflow: hidden;
  white-space: pre-line;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;

  &.description--expanded {
    display: block;
    overflow: visible;
    -webkit-line-clamp: unset;
    line-clamp: unset;
  }
`;

export const DescriptionToggle = styled.button`
  align-self: flex-start;
  padding: 0;
  border: none;
  background: none;
  font-size: 14px;
  font-weight: bold;
  color: ${theme.PRIMARY_2};
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid ${theme.PRIMARY_2};
    outline-offset: 2px;
  }
`;

export const Footer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;

  .order-card__footer {
    &__info {
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: left;
      gap: 8px;

      &--priority-value {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 4px;
      }
    }
  }

  p {
    margin: 0;
    font-size: 14px;
    color: ${theme.SECONDARY_1};
  }
`;

export const DeadlineMarker = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 4px;
  border-radius: 50%;
  font-size: 18px;
  background-color: ${theme.SURFACE_SOLID};
  color: ${({ $color }) => $color};
`;

export const PlannedDate = styled.p`
  font-size: 14px;
  font-weight: bold;
  padding: 4px 8px;
  border-radius: 4px;

  &.order-card__footer__info__planned-ending-date--in-past {
    background-color: ${theme.ERROR};
    color: ${theme.SECONDARY_1};
  }

  &.order-card__footer__info__planned-ending-date--today {
    background-color: ${theme.PRIMARY_2};
    color: ${theme.PRIMARY_1};
  }
`;
