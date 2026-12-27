import { useFormik } from 'formik';
import * as Styled from './StatusChangeModal.styles';
import { useCallback, useContext, useRef, useState } from 'react';
import axios from 'axios';
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import {
  OrderMutationResponse,
  OrderStatus,
  PostServices,
} from '../../../types/Order';
import { getNextStatus, isValidPrintFilesUrl } from '../../../util/util';
import { orderService } from '../../../api';
import { useTranslation } from 'react-i18next';
import OrdersContext from '../../../store/OrdersProvider/Orders.context';
import { useSnackbar } from '../../../hooks/useSnackbar';
import * as Yup from 'yup';

export type StatusChangeModalProps = {
  currentStatus: OrderStatus;
  isOpen?: boolean;
  orderId: number;
  isCustomerOrder?: boolean;
  onClose: () => void;
};

export type StatusData = {
  closingComment?: string;
  postalCode?: string;
  postalService?: string;
  printFilesUrl?: string | null;
};

const postServices: PostServices[] = ['d', 'city', 'aks', 'post', 'bex'];

const StatusChangeModal = ({
  currentStatus,
  isOpen = false,
  orderId,
  isCustomerOrder = false,
  onClose,
}: StatusChangeModalProps) => {
  const { t } = useTranslation();
  const { applyOrderResponse, reloadOrder } = useContext(OrdersContext);
  const { showSnackbar } = useSnackbar();
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);
  const initialValues: StatusData = {
    closingComment: '',
    postalCode: '',
    postalService: '',
    printFilesUrl: '',
  };

  const nextStatus = getNextStatus(currentStatus, isCustomerOrder);

  const isShipReady = currentStatus === 'SHIP_READY';
  const canAttachPrintFiles =
    currentStatus === 'DESIGN' ||
    (currentStatus === 'PENDING' && !isCustomerOrder);

  const onSubmit = useCallback(
    async (statusData: StatusData) => {
      if (isSendingRef.current) return;
      isSendingRef.current = true;
      setIsSending(true);
      try {
        const trimmedUrl = statusData.printFilesUrl?.trim();
        const response: OrderMutationResponse =
          await orderService.changeStatus(orderId, {
            ...statusData,
            expectedStatus: currentStatus,
            printFilesUrl: canAttachPrintFiles && trimmedUrl ? trimmedUrl : null,
          });
        applyOrderResponse(response);
        onClose();
      } catch (error) {
        console.error(error);
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          onClose();
          showSnackbar(t('status-change-conflict'), 'error');
          await reloadOrder(orderId).catch(console.error);
        } else {
          showSnackbar(t('status-change-failed'), 'error');
        }
      } finally {
        isSendingRef.current = false;
        setIsSending(false);
      }
    },
    [
      onClose,
      orderId,
      currentStatus,
      canAttachPrintFiles,
      applyOrderResponse,
      reloadOrder,
      showSnackbar,
      t,
    ]
  );

  const validationSchema = Yup.object({
    postalCode: Yup.string().when('isShipReady', (_, schema) => {
      return isShipReady
        ? schema.required(t('validation.required.postal-code'))
        : schema.notRequired();
    }),
    postalService: Yup.string().when('isShipReady', (_, schema) => {
      return isShipReady
        ? schema.required(t('validation.required.postal-service'))
        : schema.notRequired();
    }),
    printFilesUrl: Yup.string().test(
      'print-files-url',
      t('validation.invalid.print-files-url'),
      (value) => {
        const trimmed = (value ?? '').trim();
        return trimmed === '' || isValidPrintFilesUrl(trimmed);
      }
    ),
  });

  const formik = useFormik<StatusData>({
    initialValues,
    validationSchema,
    onSubmit,
  });

  return (
    <Styled.StatusChangeModalContainer
      title={t('move-to-next-state')}
      className="status-change-modal"
      isOpen={isOpen}
      showClose={!isSending}
      onClose={() => {
        formik.resetForm();
        onClose();
      }}
    >
      <form onSubmit={formik.handleSubmit}>
        <div className="fields">
          <TextField
            className="comment-input"
            label={t('comment')}
            name="closingComment"
            type="text"
            value={formik.values.closingComment}
            helperText={formik.errors.closingComment}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            multiline
            rows={4}
          />
          {canAttachPrintFiles && (
            <TextField
              className="print-files-input"
              label={t('print-files-url')}
              name="printFilesUrl"
              type="text"
              value={formik.values.printFilesUrl ?? ''}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={!!formik.errors.printFilesUrl}
              helperText={formik.errors.printFilesUrl}
              inputProps={{
                'aria-describedby': formik.errors.printFilesUrl
                  ? 'print-files-input-error'
                  : undefined,
              }}
              FormHelperTextProps={{ id: 'print-files-input-error' }}
            />
          )}
          {isShipReady && (
            <>
              <FormControl fullWidth>
                <InputLabel id="postal-service-input-label">
                  {t('postal-service')}
                </InputLabel>
                <Select
                  labelId="postal-service-input-label"
                  className="postal-service-input"
                  id="postal-service-input"
                  name="postalService"
                  value={formik.values.postalService}
                  label={t('postal-service')}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={!!formik.errors.postalService}
                >
                  {postServices.map((postService) => (
                    <MenuItem key={postService} value={postService}>
                      {t(postService)}
                    </MenuItem>
                  ))}
                </Select>
                {formik.errors.postalService && (
                  <p className="postalService--error">
                    {formik.errors.postalService}
                  </p>
                )}
              </FormControl>
              <TextField
                className="postal-code-input"
                label={t('postal-code')}
                name="postalCode"
                type="text"
                value={formik.values.postalCode}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                helperText={formik.errors.postalCode}
              />
            </>
          )}
        </div>
        <Button
          variant="contained"
          color="primary"
          fullWidth
          size="medium"
          type="submit"
          disabled={!formik.isValid || isSending}
          className="submit-button"
        >
          {t('move-to', { STATUS: t(nextStatus) })}
        </Button>
      </form>
    </Styled.StatusChangeModalContainer>
  );
};

export default StatusChangeModal;
