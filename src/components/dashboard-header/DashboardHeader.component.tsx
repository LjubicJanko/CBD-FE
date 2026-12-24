import { useCallback, useContext, useMemo, useState } from 'react';
import * as Styled from './DashboardHeader.styles';
import {
  Tooltip,
  Button,
  IconButton,
  MenuItem,
  Pagination,
  Select,
  SelectChangeEvent,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OrderSearchComponent from '../order-search/OrderSearch.component';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useHasPrivilege } from '../../hooks/useHasPrivilege';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import { privileges } from '../../util/util';
import FiltersModal from '../modals/filters/FiltersModal.component';
import useQueryParams from '../../hooks/useQueryParams';
import { orderPriorityArray, orderStatusArray } from '../../types/Order';
import { ORDERS_PER_PAGE_OPTIONS, Q_PARAM } from '../../util/constants';
import useResponsiveWidth from '../../hooks/useResponsiveWidth';
import { xxsMax } from '../../util/breakpoints';

const DashboardHeader = () => {
  const { t } = useTranslation();

  const navigate = useNavigate();

  const {
    totalElements,
    deadlineCounts,
    page,
    perPage,
    total,
    setPage,
    setPerPage,
    setSelectedOrderId,
  } = useContext(OrdersContext);

  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);

  const canAddOrder = useHasPrivilege(privileges.ORDER_CREATE);

  const { params, removeQParam, setQParam } = useQueryParams();

  const width = useResponsiveWidth();

  const isOnMobile = width < xxsMax;

  const activeFilters = useMemo(
    () => Object.keys(params).filter((key) => orderStatusArray.includes(key)),
    [params]
  );

  const activePriorities = useMemo(
    () => Object.keys(params).filter((key) => orderPriorityArray.includes(key)),
    [params]
  );

  const isDeadlineView = params[Q_PARAM.DEADLINE] === 'true';

  const hasDeadlineOrders =
    deadlineCounts.late > 0 || deadlineCounts.atRisk > 0;

  const toggleDeadlineView = useCallback(() => {
    if (isDeadlineView) {
      removeQParam(Q_PARAM.DEADLINE);
    } else {
      setQParam(Q_PARAM.DEADLINE, 'true');
    }
    setPage(0);
    setSelectedOrderId(-1);
  }, [isDeadlineView, removeQParam, setPage, setQParam, setSelectedOrderId]);

  const executionStatusLabelKey = useMemo(() => {
    switch (params[Q_PARAM.EXECUTION_STATUS]) {
      case 'ARCHIVED':
        return 'archive-orders';
      case 'ALL':
        return 'all-orders';
      default:
        return 'active-orders';
    }
  }, [params]);

  const isPausedExcluded = useMemo(
    () =>
      Q_PARAM.EXCLUDE_PAUSED in params &&
      executionStatusLabelKey === 'active-orders',
    [executionStatusLabelKey, params]
  );

  const includePaused = useCallback(
    () => removeQParam(Q_PARAM.EXCLUDE_PAUSED),
    [removeQParam]
  );

  const handleChangePerPage = useCallback(
    (event: SelectChangeEvent<number>) => {
      setPerPage(Number(event.target.value));
      setSelectedOrderId(-1);
    },
    [setPerPage, setSelectedOrderId]
  );

  const toggleFiltersModal = useCallback(
    () => setIsFiltersModalOpen((old) => !old),
    []
  );

  const handleChangePage = useCallback(
    (_event: unknown, value: number) => {
      setPage(value - 1);
      setSelectedOrderId(-1);
    },
    [setPage, setSelectedOrderId]
  );

  return (
    <Styled.Container className="dashboard-header">
      <Tooltip title={t('filters-tooltip')}>
        <Button
          variant="outlined"
          className="dashboard-header__filter"
          onClick={toggleFiltersModal}
        >
          filtriraj
          <FilterAltIcon />
        </Button>
      </Tooltip>
      <p className="dashboard-header__total">
        {t('pagination-total', { TOTAL: totalElements })}
      </p>
      <div className="dashboard-header__search">
        <OrderSearchComponent />
      </div>
      <div className="dashboard-header__create">
        {canAddOrder && (
          <Tooltip title={t('create-order')}>
            <Button
              variant="contained"
              className="dashboard-header__create--btn"
              onClick={() => navigate('/createOrder')}
            >
              <p>{t(isOnMobile ? 'create' : 'create-order')}</p>
              <AddIcon />
            </Button>
          </Tooltip>
        )}
      </div>
      <Button
        variant="outlined"
        className="dashboard-header__deadline"
        aria-pressed={isDeadlineView}
        disabled={!isDeadlineView && !hasDeadlineOrders}
        onClick={toggleDeadlineView}
      >
        {t('deadline.toggle', {
          LATE: deadlineCounts.late,
          AT_RISK: deadlineCounts.atRisk,
        })}
      </Button>
      <div className="dashboard-header__pagination">
        <Pagination count={total} page={page + 1} onChange={handleChangePage} />
        <div className="dashboard-header__pagination__per-page">
          <label id="orders-per-page-label">{t('orders-per-page')}</label>
          <Select
            labelId="orders-per-page-label"
            size="small"
            value={perPage}
            onChange={handleChangePerPage}
          >
            {ORDERS_PER_PAGE_OPTIONS.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </Select>
        </div>
      </div>
      <div className="dashboard-header__active-filters">
        {isDeadlineView ? (
          <div className="dashboard-header__active-filters--chip dashboard-header__active-filters--removable">
            {t('deadline.filter-chip')}
            <IconButton
              size="small"
              aria-label={`${t('clear')}: ${t('deadline.filter-chip')}`}
              onClick={toggleDeadlineView}
            >
              <CloseIcon fontSize="inherit" />
            </IconButton>
          </div>
        ) : (
          <div className="dashboard-header__active-filters--chip">
            {t(executionStatusLabelKey)}
          </div>
        )}
        {!isDeadlineView && isPausedExcluded && (
          <div className="dashboard-header__active-filters--chip dashboard-header__active-filters--removable">
            {t('paused-excluded')}
            <IconButton
              size="small"
              aria-label={t('include-paused-orders')}
              onClick={includePaused}
            >
              <CloseIcon fontSize="inherit" />
            </IconButton>
          </div>
        )}
        {activeFilters.map((activeFilter, index) => (
          <div
            className="dashboard-header__active-filters--chip"
            key={`filter-${index}`}
          >
            {t(activeFilter)}
          </div>
        ))}
        {activePriorities.map((activePriority, index) => (
          <div
            className="dashboard-header__active-filters--chip"
            key={`priority-${index}`}
          >
            {`${t(activePriority)} ${t('priority')}`}
          </div>
        ))}
      </div>
      {isFiltersModalOpen && (
        <FiltersModal
          isOpen={isFiltersModalOpen}
          onClose={toggleFiltersModal}
        />
      )}
    </Styled.Container>
  );
};

export default DashboardHeader;
