import { Button, TextField } from '@mui/material';
import * as Styled from './ConfirmModal.styles';
import { useTranslation } from 'react-i18next';
import { ReactNode, useEffect, useState } from 'react';

export type ConfirmModalProps = {
  text: string;
  isOpen: boolean;
  hideNote?: boolean;
  optionalNote?: boolean;
  /** Extra fields shown above the actions (e.g. a required date). */
  children?: ReactNode;
  /** Disables Confirm on top of the note rules, while children are invalid. */
  confirmDisabled?: boolean;
  onConfirm: (note: string) => void;
  onCancel: () => void;
};

const ConfirmModal = ({
  text,
  isOpen,
  hideNote = false,
  optionalNote = false,
  children,
  confirmDisabled = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) => {
  const { t } = useTranslation();
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) setNote('');
  }, [isOpen]);

  return (
    <Styled.ConfirmModalContainer
      className="confirm-modal"
      title={text}
      isOpen={isOpen}
      showClose={!hideNote}
      onClose={onCancel}
    >
      {!hideNote && (
        <TextField
          className="comment-input"
          label={optionalNote ? t('comment-optional') : t('comment')}
          name="closingComment"
          type="text"
          fullWidth
          value={note}
          onChange={(val) => setNote(val.target.value)}
          multiline
          rows={4}
        />
      )}
      {children}
      <div className="actions">
        <Button className="actions__cancel" onClick={onCancel}>
          {t('back')}
        </Button>
        <Button
          className="actions__confirm"
          disabled={
            confirmDisabled || (!hideNote && !optionalNote && note === '')
          }
          onClick={() => onConfirm(optionalNote ? note.trim() : note)}
          variant='contained'
        >
          {t('confirm')}
        </Button>
      </div>
    </Styled.ConfirmModalContainer>
  );
};

export default ConfirmModal;
