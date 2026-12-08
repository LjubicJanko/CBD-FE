import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import classNames from 'classnames';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OrderExecutionStatusEnum, OrderStatusEnum, OrderStatusHistory } from '../../../types/Order';
import * as Styled from './ChangeHistory.styles';
import PrintFilesLink from '../../print-files-link/PrintFilesLink.component';
import { isSafeHttpsHref } from '../../../util/util';
import { ShippedInfoTooltip } from './shipped-tooltip/ShippedTooltip.component';
import { formatDateTime } from '../../../util/date';
import OrdersContext from '../../../store/OrdersProvider/Orders.context';

export const LINKED_ROW_HIGHLIGHT_MS = 3000;

export type ChangeHistoryProps = {
  orderId: number;
  statusHistory: OrderStatusHistory[];
};

const getStatusLabel = (row: OrderStatusHistory, t: (key: string) => string): string => {
  if (row.eventType === 'COMBINED') {
    return t('combined');
  }
  if (row.executionStatus === OrderExecutionStatusEnum.PAUSED) {
    return t('paused');
  }
  if (row.executionStatus === OrderExecutionStatusEnum.CANCELED) {
    return t('canceled');
  }
  if (row.executionStatus === OrderExecutionStatusEnum.ARCHIVED) {
    return t('archived');
  }
  if (row.executionStatus === OrderExecutionStatusEnum.ACTIVE) {
    if (
      row.previousExecutionStatus === OrderExecutionStatusEnum.ARCHIVED ||
      row.previousExecutionStatus === OrderExecutionStatusEnum.CANCELED
    ) {
      return t('restored');
    }
    return t('reactivated');
  }
  return row.status ? t(row.status) : '';
};

const executionStatusNameKeys = new Map<string, string>([
  [OrderExecutionStatusEnum.ACTIVE, 'execution-status-active'],
  [OrderExecutionStatusEnum.PAUSED, 'paused'],
  [OrderExecutionStatusEnum.CANCELED, 'canceled'],
  [OrderExecutionStatusEnum.ARCHIVED, 'archived'],
]);

const getTransitionLabel = (
  row: OrderStatusHistory,
  t: (key: string) => string
): string | null => {
  if (row.eventType === 'COMBINED') return null;
  const fromKey = row.previousExecutionStatus
    ? executionStatusNameKeys.get(row.previousExecutionStatus)
    : undefined;
  const toKey = row.executionStatus
    ? executionStatusNameKeys.get(row.executionStatus)
    : undefined;
  if (!fromKey || !toKey) return null;
  return `${t(fromKey)} → ${t(toKey)}`;
};

const isExecutionStatusEntry = (row: OrderStatusHistory): boolean => {
  return row.executionStatus !== null && row.executionStatus !== undefined;
};

const ChangeHistoryComponent = ({ orderId, statusHistory }: ChangeHistoryProps) => {
  const { t } = useTranslation();
  const { linkedHistoryId, setLinkedHistoryId } = useContext(OrdersContext);
  const containerRef = useRef<HTMLDivElement>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  // Deep link to a history row: scroll it into view and highlight it briefly.
  // An id that isn't in this order's history is simply dropped.
  useEffect(() => {
    if (linkedHistoryId === null) return;
    const row = containerRef.current?.querySelector(
      `[data-history-id="${linkedHistoryId}"]`
    );
    if (row) {
      row.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      setHighlightedId(linkedHistoryId);
    }
    setLinkedHistoryId(null);
  }, [linkedHistoryId, setLinkedHistoryId]);

  useEffect(() => {
    if (highlightedId === null) return;
    const timeout = window.setTimeout(
      () => setHighlightedId(null),
      LINKED_ROW_HIGHLIGHT_MS
    );
    return () => window.clearTimeout(timeout);
  }, [highlightedId]);

  return (
    <Styled.ChangeHistoryContainer className="change-history" ref={containerRef}>
      <Table
        aria-label="simple table"
        className="change-history__table"
      >
        <TableHead className="change-history__header">
          <TableRow>
            <TableCell className="change-history__header-cell">
              {t('status')}
            </TableCell>
            <TableCell className="change-history__header-cell">
              {t('user')}
            </TableCell>
            <TableCell className="change-history__header-cell">
              {t('comment')}
            </TableCell>
            <TableCell className="change-history__header-cell">
              {t('timestamp')}
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {statusHistory.map((row) => {
            const transitionLabel = getTransitionLabel(row, t);
            return (
              <TableRow
                key={row.id}
                data-history-id={row.id}
                className={classNames('change-history__row', {
                  'change-history__row--linked': row.id === highlightedId,
                  'change-history__row--paused': row.executionStatus === OrderExecutionStatusEnum.PAUSED,
                  'change-history__row--reactivated': row.executionStatus === OrderExecutionStatusEnum.ACTIVE,
                })}
                sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
              >
                <TableCell
                  component="th"
                  scope="row"
                  data-label={t('status')}
                  className={classNames(
                    'change-history__cell',
                    'change-history__cell--status',
                    {
                      'change-history__cell--execution-status': isExecutionStatusEntry(row),
                    }
                  )}
                >
                  <div>{getStatusLabel(row, t)}</div>
                  {transitionLabel && (
                    <div className="change-history__transition">
                      {transitionLabel}
                    </div>
                  )}
                </TableCell>
                <TableCell data-label={t('user')} className="change-history__cell change-history__cell--user">
                  {row.user}
                </TableCell>
                <TableCell data-label={t('comment')} className="change-history__cell change-history__cell--comment">
                  {row.eventType === 'COMBINED' && row.relatedOrderNames?.length
                    ? t('combined-with', { names: row.relatedOrderNames.join(', ') })
                    : row.closingComment}
                  {row.status === OrderStatusEnum.PRINT_READY &&
                    row.eventType !== 'COMBINED' &&
                    isSafeHttpsHref(row.printFilesUrl) && (
                      <div className="change-history__print-files">
                        <PrintFilesLink url={row.printFilesUrl} />
                      </div>
                    )}
                </TableCell>
                <TableCell data-label={t('timestamp')} className="change-history__cell change-history__cell--timestamp">
                  <p>{formatDateTime(row.creationTime)}</p>
                  {row.status === OrderStatusEnum.SHIPPED && (
                    <ShippedInfoTooltip row={row} orderId={orderId} />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Styled.ChangeHistoryContainer>
  );
};

export default ChangeHistoryComponent;
