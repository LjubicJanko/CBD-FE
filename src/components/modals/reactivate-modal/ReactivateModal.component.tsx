import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs, { Dayjs } from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    API_DATE_FORMAT,
    DATE_FORMAT,
    defaultPlannedEndingDate,
} from '../../../util/date';
import ConfirmModal from '../confirm-modal/ConfirmModal.component';
import * as Styled from './ReactivateModal.styles';

export type ReactivateModalProps = {
    /** Confirmation question (reactivate or restore). */
    text: string;
    /** Receives the new expected completion date as YYYY-MM-DD. */
    onConfirm: (plannedEndingDate: string) => void;
    onCancel: () => void;
};

const isValidPlannedEndingDate = (date: Dayjs | null): date is Dayjs =>
    !!date && date.isValid() && !date.isBefore(dayjs(), 'day');

/**
 * Confirmation for reactivating a paused order, or restoring one whose
 * expected completion date was cleared, so a new date is required. Mount it
 * only while open: the default (today + 2 weeks) is computed when it mounts.
 */
const ReactivateModal = ({
    text,
    onConfirm,
    onCancel,
}: ReactivateModalProps) => {
    const { t } = useTranslation();
    const [date, setDate] = useState<Dayjs | null>(defaultPlannedEndingDate);

    return (
        <ConfirmModal
            isOpen
            text={text}
            hideNote
            confirmDisabled={!isValidPlannedEndingDate(date)}
            onConfirm={() => {
                if (isValidPlannedEndingDate(date)) {
                    onConfirm(date.format(API_DATE_FORMAT));
                }
            }}
            onCancel={onCancel}
        >
            <Styled.DateField className="reactivate-date">
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                        label={t('reactivate-date-label')}
                        format={DATE_FORMAT}
                        value={date}
                        onChange={setDate}
                        disablePast
                    />
                </LocalizationProvider>
            </Styled.DateField>
        </ConfirmModal>
    );
};

export default ReactivateModal;
