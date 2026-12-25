import CancelIcon from '@mui/icons-material/Cancel';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import MergeIcon from '@mui/icons-material/CallMerge';
import PauseIcon from '@mui/icons-material/Pause';
import ReplayIcon from '@mui/icons-material/Replay';
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined';
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Select,
  SelectChangeEvent,
  Step,
  StepLabel,
  Stepper,
  Tab,
  Tabs,
  Tooltip,
} from '@mui/material';
import axios from 'axios';
import classNames from 'classnames';
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orderService } from '../../api';
import { usePrivileges } from '../../hooks/usePrivileges';
import useResponsiveWidth from '../../hooks/useResponsiveWidth';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useIsCompanyAdmin } from '../../hooks/useRole';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import {
  Order,
  OrderExecutionStatusEnum,
  OrderStatusEnum,
} from '../../types/Order';
import { xxsMax } from '../../util/breakpoints';
import { extensionStatuses, statuses } from '../../util/util';
import ConfirmModal, {
  ConfirmModalProps,
} from '../modals/confirm-modal/ConfirmModal.component';
import ReactivateModal from '../modals/reactivate-modal/ReactivateModal.component';
import StatusChangeModal from '../modals/status-change/StatusChangeModal.component';
import * as Styled from './OrderDetails.styles';
import ChangeHistoryComponent from './components/ChangeHistory.component';
import ContactInfo from './components/contact-info/ContactInfo.component';
import OrderInfoForm from './components/order-info-form/OrderInfoForm.component';
import OrderInfoOverview from './components/order-info-overview/OrderInfoOverview.component';
import OrderPayments from './components/order-payments/OrderPayments.component';
import ContactInfoForm from './components/contact-info-form/ContactInfoForm.component';
import CombineExtensionsModal from '../modals/combine-extensions/CombineExtensionsModal.component';

// Mirrors the `description` property of the backend's 403 ProblemDetail
// (GlobalExceptionHandler, AccessDeniedException). Keep in sync with the BE.
// privateClient only inspects `data.message` for 403s, so this does not
// interfere with its recovery logic.
const STATUS_FORBIDDEN_DESCRIPTION ='You are not authorized to access this resource';

const EMPTY_CONFIRM_MODAL: ConfirmModalProps = {
  isOpen: false,
  text: '',
  hideNote: false,
  onConfirm: () => {},
  onCancel: () => {},
};

export type OrderDetailsProps = { order?: Order };

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3, px: 0 }}>{children}</Box>}
    </div>
  );
}

const OrderDetailsComponent = () => {
  const { t } = useTranslation();
  const {
    selectedOrder,
    setSelectedOrder,
    setSelectedOrderId,
    applyOrderResponse,
    removeOrderInOverviewList,
    refreshOrdersAfterStatusChange,
  } = useContext(OrdersContext);

  const privileges = usePrivileges();

  const width = useResponsiveWidth();

  const { showSnackbar } = useSnackbar();

  const isAdmin = useIsCompanyAdmin();

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isCombineModalOpen, setIsCombineModalOpen] = useState(false);
  // A new expected date is needed when reactivating a paused order, or when
  // restoring an order whose date was cleared (it was paused before).
  const [reactivateModalText, setReactivateModalText] = useState<
    string | null
  >(null);
  const [confirmModalProps, setConfirmModalProps] =
    useState(EMPTY_CONFIRM_MODAL);

  const isPaused = useMemo(
    () => selectedOrder?.executionStatus === OrderExecutionStatusEnum.PAUSED,
    [selectedOrder?.executionStatus]
  );

  const isCanceled = useMemo(
    () => selectedOrder?.executionStatus === OrderExecutionStatusEnum.CANCELED,
    [selectedOrder?.executionStatus]
  );

  const canArchive = useMemo(
    () =>
      isAdmin &&
      selectedOrder?.status === OrderStatusEnum.DONE &&
      selectedOrder.executionStatus !== OrderExecutionStatusEnum.ARCHIVED &&
      selectedOrder.executionStatus !== OrderExecutionStatusEnum.CANCELED,
    [isAdmin, selectedOrder?.executionStatus, selectedOrder?.status]
  );

  const isArchived = useMemo(
    () =>
      selectedOrder?.executionStatus === OrderExecutionStatusEnum.ARCHIVED ||
      selectedOrder?.executionStatus === OrderExecutionStatusEnum.CANCELED,
    [selectedOrder?.executionStatus]
  );

  const shouldShowForm = useMemo(
    () => privileges.canEditData && !isPaused && !isArchived,
    [privileges.canEditData, isPaused, isArchived]
  );

  const statusesToUse = useMemo(() => {
    if (selectedOrder?.status !== 'PENDING') return statuses;

    return extensionStatuses;
  }, [selectedOrder?.status]);

  const [value, setValue] = React.useState(0);
  const { linkedHistoryId } = useContext(OrdersContext);

  // A notification deep link to a history row opens the history tab.
  useEffect(() => {
    if (linkedHistoryId !== null) setValue(1);
  }, [linkedHistoryId]);

  const isMobile = width < xxsMax;

  const tabOptions = useMemo(() => {
    const options = [
      { label: t('information'), index: 0 },
      { label: t('change-history'), index: 1 },
      ...(privileges.canAddPayment
        ? [{ label: t('payments'), index: 2 }]
        : []),
      { label: t('contact-info'), index: 3 },
    ];
    return options;
  }, [t, privileges.canAddPayment]);

  const handleChange = (_: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  const handleSelectChange = (event: SelectChangeEvent<number>) => {
    setValue(event.target.value as number);
  };

  const isMoveButtonDisabled = useMemo(() => {
    const movePermissions = {
      PENDING: privileges.canMoveToPrintReady,
      DESIGN: privileges.canMoveToPrintReady,
      PRINT_READY: privileges.canMoveToPrinting,
      PRINTING: privileges.canMoveToSewing,
      SEWING: privileges.canMoveToShipReady,
      SHIP_READY: privileges.canMoveToShipped,
      SHIPPED: privileges.canMoveToDone,
      DONE: false,
    };

    return (
      !movePermissions[selectedOrder?.status as OrderStatusEnum] ||
      isPaused ||
      !selectedOrder?.plannedEndingDate
    );
  }, [
    isPaused,
    privileges.canMoveToDone,
    privileges.canMoveToPrintReady,
    privileges.canMoveToPrinting,
    privileges.canMoveToSewing,
    privileges.canMoveToShipReady,
    privileges.canMoveToShipped,
    selectedOrder,
  ]);

  const nonActiveBanner = useMemo(
    () => (
      <Tooltip title={selectedOrder?.pausingComment}>
        <Chip
          className={classNames('execution-chip', {
            'execution-chip--canceled': isCanceled,
          })}
          label={(isCanceled ? t('canceled') : t('paused')).toUpperCase()}
        />
      </Tooltip>
    ),
    [isCanceled, selectedOrder?.pausingComment, t]
  );

  const resetConfirmModal = useCallback(
    () => setConfirmModalProps(EMPTY_CONFIRM_MODAL),
    []
  );

  const openConfirmModal = useCallback(
    (
      text: string,
      onConfirm: (note: string) => void,
      options: { hideNote?: boolean; optionalNote?: boolean } = {}
    ) => {
      setConfirmModalProps({
        isOpen: true,
        text,
        hideNote: options.hideNote,
        optionalNote: options.optionalNote,
        onConfirm,
        onCancel: resetConfirmModal,
      });
    },
    [resetConfirmModal]
  );

  const changeOrderStatus = useCallback(
    async (
      status: OrderExecutionStatusEnum,
      note: string,
      plannedEndingDate?: string
    ) => {
      if (!selectedOrder || !selectedOrder?.id) return;
      let succeeded = false;
      try {
        const orderResponse = await orderService.changeExecutionStatus(
          selectedOrder.id,
          status,
          note,
          plannedEndingDate
        );
        showSnackbar(t('status-changed'), 'success');
        applyOrderResponse(orderResponse);
        succeeded = true;
      } catch (error) {
        console.error(error);
        const isForbidden =
          axios.isAxiosError(error) &&
          error.response?.status === 403 &&
          error.response.data?.description === STATUS_FORBIDDEN_DESCRIPTION;
        showSnackbar(
          t(
            isForbidden
              ? 'status-change-forbidden'
              : 'execution-status-change-failed'
          ),
          'error'
        );
      }
      resetConfirmModal();
      setReactivateModalText(null);
      // The order may have left the current filter, so re-sync the list.
      if (succeeded) await refreshOrdersAfterStatusChange();
    },
    [
      selectedOrder,
      refreshOrdersAfterStatusChange,
      resetConfirmModal,
      showSnackbar,
      t,
      applyOrderResponse,
    ]
  );

  const handleDeleteOrder = useCallback(async () => {
    if (!selectedOrder?.id) return;
    try {
      await orderService.deleteOrder(selectedOrder.id);
      showSnackbar(t('order-deleted'), 'success');
      removeOrderInOverviewList(selectedOrder);
      setSelectedOrder(null);
    } catch (error) {
      console.error(error);
    }
  }, [
    removeOrderInOverviewList,
    selectedOrder,
    setSelectedOrder,
    showSnackbar,
    t,
  ]);

  const toggleStatusModal = useCallback(() => {
    setIsStatusModalOpen((prev) => !prev);
  }, []);

  const actionButtons = useMemo(
    () => [
      {
        show:
          privileges.canPauseOrder &&
          selectedOrder?.executionStatus === OrderExecutionStatusEnum.ACTIVE,
        label: t('pause'),
        icon: <PauseIcon />,
        onClick: () =>
          openConfirmModal(t('pause-reason'), (note: string) =>
            changeOrderStatus(OrderExecutionStatusEnum.PAUSED, note)
          ),
      },
      {
        show: privileges.canPauseOrder && isPaused,
        label: t('reactivate'),
        icon: <ReplayIcon />,
        onClick: () => setReactivateModalText(t('reactivate-confirm')),
      },
      {
        show:
          privileges.canCancelOrder &&
          ['ACTIVE', 'PAUSED'].includes(selectedOrder?.executionStatus || ''),
        label: t('cancel'),
        icon: <CancelIcon />,
        onClick: () =>
          openConfirmModal(t('cancel-reason'), (note: string) =>
            changeOrderStatus(OrderExecutionStatusEnum.CANCELED, note)
          ),
      },
      {
        show: privileges.canCancelOrder,
        label: t('delete'),
        icon: <DeleteIcon />,
        onClick: () =>
          openConfirmModal(t('delete-confirm'), handleDeleteOrder, {
            hideNote: true,
          }),
      },
      {
        show: canArchive,
        label: t('archive'),
        icon: <Inventory2OutlinedIcon />,
        onClick: () =>
          openConfirmModal(
            t('archive-title'),
            (note: string) =>
              changeOrderStatus(OrderExecutionStatusEnum.ARCHIVED, note),
            { hideNote: true }
          ),
      },
      {
        show: isAdmin && isArchived,
        label: t('restore'),
        icon: <UnarchiveOutlinedIcon />,
        onClick: () =>
          selectedOrder?.plannedEndingDate
            ? openConfirmModal(
                t('restore-confirm'),
                (note: string) =>
                  changeOrderStatus(OrderExecutionStatusEnum.ACTIVE, note),
                { optionalNote: true }
              )
            : setReactivateModalText(t('restore-confirm')),
      },
      {
        show:
          privileges.canEditData &&
          privileges.canCancelOrder &&
          !!selectedOrder?.extension &&
          selectedOrder?.executionStatus === OrderExecutionStatusEnum.ACTIVE,
        label: t('combine-extensions'),
        icon: <MergeIcon />,
        onClick: () => setIsCombineModalOpen(true),
      },
    ],
    [
      canArchive,
      changeOrderStatus,
      handleDeleteOrder,
      isAdmin,
      isArchived,
      isPaused,
      openConfirmModal,
      privileges.canCancelOrder,
      privileges.canEditData,
      privileges.canPauseOrder,
      selectedOrder?.executionStatus,
      selectedOrder?.extension,
      selectedOrder?.plannedEndingDate,
      t,
    ]
  );

  const stepper = useMemo(() => {
    if (!selectedOrder) return null;

    return (
      <div className="order-details__stepper-container">
        {width >= xxsMax ? (
          <Stepper
            className="order-details__stepper-container__stepper"
            activeStep={statusesToUse.indexOf(selectedOrder?.status)}
            orientation={width < xxsMax ? 'vertical' : 'horizontal'}
            alternativeLabel={width >= xxsMax}
          >
            {statusesToUse.map((status) => {
              return (
                <Step key={status}>
                  <StepLabel>{t(status)}</StepLabel>
                </Step>
              );
            })}
          </Stepper>
        ) : (
          <>
            <div className="order-details__stepper-container__status">
              {`Status: ${t(selectedOrder?.status)}`}
            </div>
            <Stepper
              className="order-details__stepper-container__stepper-mobile"
              activeStep={statusesToUse.indexOf(selectedOrder?.status)}
            >
              {statusesToUse.map((status) => (
                <Step
                  key={status}
                  className={classNames({
                    active: status === selectedOrder?.status,
                  })}
                >
                  <div className="step"></div>
                </Step>
              ))}
            </Stepper>
          </>
        )}
        <div className="order-details__stepper-container__buttons">
          {selectedOrder?.status !== OrderStatusEnum.DONE &&
            !isArchived &&
            !isMoveButtonDisabled && (
              <Button
                key={isStatusModalOpen ? 'openned' : 'closed'}
                variant="contained"
                color="primary"
                fullWidth
                size="medium"
                disabled={isMoveButtonDisabled}
                onClick={toggleStatusModal}
              >
                {t('move-to-next-state')}
                <img
                  src="/arrow-icon.svg"
                  alt="icon"
                  style={{ width: '18px' }}
                />
              </Button>
            )}
        </div>
      </div>
    );
  }, [
    isArchived,
    isMoveButtonDisabled,
    isStatusModalOpen,
    selectedOrder,
    statusesToUse,
    t,
    toggleStatusModal,
    width,
  ]);

  if (!selectedOrder) return null;

  return (
    <Styled.OrderDetailsContainer
      className="order-details"
      key={selectedOrder?.id}
    >
      <div className="order-details__header">
        <IconButton
          size="small"
          onClick={() => setSelectedOrderId(0)}
          className="order-details__header__close-btn"
        >
          <CloseIcon />
        </IconButton>
        <div className="order-details__header__tracking-id">
          <span className="order-details__header__tracking-id--full">{t('tracking-id', { TRACKING_ID: selectedOrder.trackingId })}</span>
          <span className="order-details__header__tracking-id--short">ID: {selectedOrder.trackingId}</span>
          <IconButton
            className="postal-code-copy"
            size="small"
            onClick={() => {
              navigator.clipboard.writeText(selectedOrder.trackingId);
              showSnackbar(t('postal-code-coppied'), 'success');
            }}
          >
            <ContentCopyIcon fontSize="small" />
          </IconButton>
        </div>
        <div className="order-details__header__actions">
          {actionButtons.map(
            ({ show, label, icon, onClick }, index) =>
              show && (
                <Tooltip key={index} title={label}>
                  <IconButton
                    className="order-details__header__actions--btn"
                    size="small"
                    onClick={onClick}
                  >
                    {icon}
                  </IconButton>
                </Tooltip>
              )
          )}
        </div>
      </div>
      {(isCanceled || isPaused) && nonActiveBanner}
      <Divider />
      {stepper}
      {isMobile ? (
        <Select
          className="order-details__tab-select"
          value={value}
          onChange={handleSelectChange}
          size="small"
          fullWidth
        >
          {tabOptions.map((option) => (
            <MenuItem key={option.index} value={option.index}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      ) : (
        <Box className="order-details__tabs-box">
          <Tabs
            className="order-details__tabs-box__tabs"
            value={value}
            onChange={handleChange}
            aria-label="basic tabs example"
          >
            <Tab label={t('information')} />
            <Tab label={t('change-history')} />
            {privileges.canAddPayment && <Tab label={t('payments')} />}
            <Tab label={t('contact-info')} />
          </Tabs>
        </Box>
      )}
      <CustomTabPanel value={value} index={0}>
        {shouldShowForm ? (
          <OrderInfoForm />
        ) : (
          <OrderInfoOverview selectedOrder={selectedOrder} />
        )}
      </CustomTabPanel>
      <CustomTabPanel value={value} index={1}>
        <ChangeHistoryComponent
          orderId={selectedOrder.id}
          statusHistory={selectedOrder.statusHistory}
        />
      </CustomTabPanel>
      {privileges.canAddPayment && (
        <CustomTabPanel value={value} index={2}>
          <OrderPayments
            orderId={selectedOrder.id}
            payments={selectedOrder.payments}
            isAddingDisabled={
              selectedOrder.executionStatus !== OrderExecutionStatusEnum.ACTIVE
            }
          />
        </CustomTabPanel>
      )}
      <CustomTabPanel value={value} index={3}>
        {shouldShowForm ? (
          <ContactInfoForm initialContactInfo={selectedOrder.contactInfo} />
        ) : (
          <ContactInfo contactInfo={selectedOrder.contactInfo} />
        )}
      </CustomTabPanel>
      {isStatusModalOpen && (
        <StatusChangeModal
          orderId={selectedOrder.id}
          currentStatus={selectedOrder.status}
          isOpen={isStatusModalOpen}
          onClose={toggleStatusModal}
        />
      )}
      <ConfirmModal {...confirmModalProps} />
      {reactivateModalText !== null && (
        <ReactivateModal
          text={reactivateModalText}
          onConfirm={(plannedEndingDate) =>
            changeOrderStatus(
              OrderExecutionStatusEnum.ACTIVE,
              '',
              plannedEndingDate
            )
          }
          onCancel={() => setReactivateModalText(null)}
        />
      )}
      {isCombineModalOpen && selectedOrder && (
        <CombineExtensionsModal
          isOpen={isCombineModalOpen}
          onClose={() => setIsCombineModalOpen(false)}
          currentOrder={selectedOrder}
        />
      )}
    </Styled.OrderDetailsContainer>
  );
};

export default OrderDetailsComponent;
