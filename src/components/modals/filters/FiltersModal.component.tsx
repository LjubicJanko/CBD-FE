import {
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  SelectChangeEvent,
} from '@mui/material';
import classNames from 'classnames';
import { useCallback, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useQueryParams from '../../../hooks/useQueryParams';
import OrdersContext from '../../../store/OrdersProvider/Orders.context';
import {
  OrderPriority,
  orderPriorityArray,
  OrderPriorityEnum,
  OrderStatus,
  orderStatusArray,
  OrderStatusEnum,
} from '../../../types/Order';
import * as Styled from './FiltersModal.styles';
import { Q_PARAM } from '../../../util/constants';
import theme from '../../../styles/theme';
import TuneIcon from '@mui/icons-material/Tune';

export type FiltersModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

type ButtonVariants = {
  [key: string]: boolean;
};

export type SortCriteriaType = 'expected-date' | 'creation-date';
export type SortType = 'asc' | 'desc';
export type ExecutionStatusType = 'ACTIVE' | 'ARCHIVED' | 'ALL';

const FiltersModal = ({ isOpen, onClose }: FiltersModalProps) => {
  const { t } = useTranslation();
  const { setSelectedOrderId } = useContext(OrdersContext);
  const {
    params,
    setMultipleQParams,
    setQParam,
    removeQParam,
    removeMultipleQParams,
  } = useQueryParams();
  const [sortByCriteria, setSortByCriteria] = useState(
    (params[Q_PARAM.SORT_CRITERIA] as SortCriteriaType) ?? 'expected-date'
  );
  const [sort, setSort] = useState<SortType>(
    (params[Q_PARAM.SORT] as SortType) ?? 'desc'
  );
  const [executionStatus, setExecutionStatus] = useState<ExecutionStatusType>(
    (params[Q_PARAM.EXECUTION_STATUS] as ExecutionStatusType) ?? 'ACTIVE'
  );
  // Only the unchecked state lives in the URL, so links without the param
  // keep showing paused orders.
  const [includePaused, setIncludePaused] = useState(
    !(Q_PARAM.EXCLUDE_PAUSED in params)
  );

  const initialVariants: ButtonVariants = useMemo(
    () => ({
      PENDING: 'PENDING' in params,
      DESIGN: 'DESIGN' in params,
      PRINT_READY: 'PRINT_READY' in params,
      PRINTING: 'PRINTING' in params,
      SEWING: 'SEWING' in params,
      SHIP_READY: 'SHIP_READY' in params,
      SHIPPED: 'SHIPPED' in params,
      DONE: 'DONE' in params,
    }),
    [params]
  );

  const initialPriorityVariants: ButtonVariants = useMemo(
    () => ({
      LOW: 'LOW' in params,
      MEDIUM: 'MEDIUM' in params,
      HIGH: 'HIGH' in params,
    }),
    [params]
  );

  const [selectedStatuses, setSelectedStatuses] = useState(initialVariants);
  const [selectedPriorities, setSelectedPriorities] = useState(
    initialPriorityVariants
  );

  const filterButtonsConfig: {
    label: string;
    key: OrderStatus;
    variant: 'filled' | 'outlined';
  }[] = useMemo(
    () => [
      {
        label: t('PENDING'),
        key: 'PENDING',
        variant: selectedStatuses[OrderStatusEnum.PENDING]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('DESIGN'),
        key: 'DESIGN',
        variant: selectedStatuses[OrderStatusEnum.DESIGN]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('PRINT_READY'),
        key: 'PRINT_READY',
        variant: selectedStatuses[OrderStatusEnum.PRINT_READY]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('PRINTING'),
        key: 'PRINTING',
        variant: selectedStatuses[OrderStatusEnum.PRINTING]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('SEWING'),
        key: 'SEWING',
        variant: selectedStatuses[OrderStatusEnum.SEWING]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('SHIP_READY'),
        key: 'SHIP_READY',
        variant: selectedStatuses[OrderStatusEnum.SHIP_READY]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('SHIPPED'),
        key: 'SHIPPED',
        variant: selectedStatuses[OrderStatusEnum.SHIPPED]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('DONE'),
        key: 'DONE',
        variant: selectedStatuses[OrderStatusEnum.DONE] ? 'filled' : 'outlined',
      },
    ],
    [selectedStatuses, t]
  );

  const prioritiesButtonsConfig: {
    label: string;
    key: OrderPriority;
    variant: 'filled' | 'outlined';
  }[] = useMemo(
    () => [
      {
        label: t('LOW'),
        key: 'LOW',
        variant: selectedPriorities[OrderPriorityEnum.LOW]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('MEDIUM'),
        key: 'MEDIUM',
        variant: selectedPriorities[OrderPriorityEnum.MEDIUM]
          ? 'filled'
          : 'outlined',
      },
      {
        label: t('HIGH'),
        key: 'HIGH',
        variant: selectedPriorities[OrderPriorityEnum.HIGH]
          ? 'filled'
          : 'outlined',
      },
    ],
    [selectedPriorities, t]
  );

  const filterTitle = useMemo(
    () => (
      <span className="title">
        <TuneIcon />
        {t('filters')}
      </span>
    ),
    [t]
  );

  const toggleVariant = useCallback((key: OrderStatus) => {
    setSelectedStatuses((old) => ({
      ...old,
      [key]: !old[key],
    }));
  }, []);

  const togglePriorityVariant = useCallback((key: OrderPriority) => {
    setSelectedPriorities((old) => ({
      ...old,
      [key]: !old[key],
    }));
  }, []);

  const clearAllStatuses = useCallback(() => {
    setSelectedStatuses((old) =>
      Object.keys(old).reduce((acc, key) => {
        acc[key as OrderStatus] = false;
        return acc;
      }, {} as ButtonVariants)
    );
    setSelectedPriorities((old) =>
      Object.keys(old).reduce((acc, key) => {
        acc[key as OrderPriority] = false;
        return acc;
      }, {} as ButtonVariants)
    );
    setSortByCriteria('expected-date');
    setSort('desc');
    setExecutionStatus('ACTIVE');
    setIncludePaused(true);
  }, []);

  const updateQParams = useCallback(() => {
    removeMultipleQParams(orderStatusArray);
    removeMultipleQParams(orderPriorityArray);

    const activeStatuses = Object.entries(selectedStatuses)
      .filter(([, isActive]) => isActive)
      .reduce((acc, [key]) => ({ ...acc, [key]: 'true' }), {});

    const activePriorities = Object.entries(selectedPriorities)
      .filter(([, isActive]) => isActive)
      .reduce((acc, [key]) => ({ ...acc, [key]: 'true' }), {});

    setSelectedOrderId(0);
    setMultipleQParams(activeStatuses);
    setMultipleQParams(activePriorities);
    setQParam(Q_PARAM.SORT_CRITERIA, sortByCriteria);
    setQParam(Q_PARAM.SORT, sort);
    setQParam(Q_PARAM.EXECUTION_STATUS, executionStatus);
    if (executionStatus === 'ACTIVE' && !includePaused) {
      setQParam(Q_PARAM.EXCLUDE_PAUSED, 'true');
    } else {
      removeQParam(Q_PARAM.EXCLUDE_PAUSED);
    }

    onClose();
  }, [
    executionStatus,
    includePaused,
    onClose,
    removeMultipleQParams,
    removeQParam,
    selectedPriorities,
    selectedStatuses,
    setMultipleQParams,
    setQParam,
    setSelectedOrderId,
    sort,
    sortByCriteria,
  ]);

  const handleChangeExecutionStatus = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = (event.target as HTMLInputElement).value;
      setExecutionStatus(value as ExecutionStatusType);
    },
    []
  );

  return (
    <Styled.FiltersModalContainer
      title={filterTitle}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className="statuses">
        {filterButtonsConfig.map(({ key, label, variant }) => (
          <Chip
            key={key}
            className={classNames('filter-button', key)}
            label={label}
            variant="outlined"
            onClick={() => toggleVariant(key)}
            style={{
              backgroundColor:
                variant === 'filled' ? theme.SECONDARY_2 : theme.PRIMARY_1,
            }}
          />
        ))}
      </div>
      <Divider color={theme.SECONDARY_2} />
      <label id="choose-priority-label">{t('choose-priority')}</label>
      <div className="priorities">
        {prioritiesButtonsConfig.map(({ key, label, variant }) => (
          <Chip
            key={key}
            className={classNames('filter-button', key)}
            label={label}
            variant="outlined"
            onClick={() => togglePriorityVariant(key)}
            style={{
              backgroundColor:
                variant === 'filled' ? theme.SECONDARY_2 : theme.PRIMARY_1,
            }}
          />
        ))}
      </div>
      <Divider color={theme.SECONDARY_2} />
      <div className="sort-row">
        <div className="sort-field">
          <label id="sort-by-label">{t('sort-by')}</label>
          <Select
            labelId="sort-by-label"
            id="sort-by-criteria"
            value={sortByCriteria}
            onChange={(event: SelectChangeEvent) =>
              setSortByCriteria(event.target.value as SortCriteriaType)
            }
            className="custom-select"
          >
            <MenuItem value="expected-date">
              {t('sort-by-expected-date')}
            </MenuItem>
            <MenuItem value="creation-date">
              {t('sort-by-creation-date')}
            </MenuItem>
          </Select>
        </div>
        <div className="sort-field">
          <label id="sort-order-label">{t('sort-order')}</label>
          <Select
            labelId="sort-order-label"
            id="sort-by-select"
            value={sort}
            onChange={(event: SelectChangeEvent) =>
              setSort(event.target.value as SortType)
            }
            className="custom-select"
          >
            <MenuItem value="desc">{t('newest-to-oldest')}</MenuItem>
            <MenuItem value="asc">{t('oldest-to-newest')}</MenuItem>
          </Select>
        </div>
      </div>
      <Divider />
      <RadioGroup
        value={executionStatus}
        className="archive-radio"
        row
        onChange={handleChangeExecutionStatus}
      >
        <FormControlLabel
          value="ACTIVE"
          control={<Radio />}
          label={t('active-orders')}
        />
        <FormControlLabel
          value="ARCHIVED"
          control={<Radio />}
          label={t('archive-orders')}
        />
        <FormControlLabel
          value="ALL"
          control={<Radio />}
          label={t('all-orders')}
        />
      </RadioGroup>
      {executionStatus === 'ACTIVE' && (
        <FormControlLabel
          className="include-paused"
          control={
            <Checkbox
              checked={includePaused}
              onChange={(event) => setIncludePaused(event.target.checked)}
            />
          }
          label={t('include-paused-orders')}
        />
      )}
      <Divider />
      <div className="actions">
        <Button
          className="clear-button"
          variant="outlined"
          color="info"
          onClick={clearAllStatuses}
        >
          {t('clear')}
        </Button>
        <Button
          className="submit-button"
          variant="contained"
          color="secondary"
          onClick={updateQParams}
        >
          {t('apply')}
        </Button>
      </div>
    </Styled.FiltersModalContainer>
  );
};

export default FiltersModal;
