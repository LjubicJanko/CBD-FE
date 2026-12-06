import { Button, TextField } from '@mui/material';
import { useFormik } from 'formik';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import { Banner, CreateBannerData } from '../../../types/Banner';
import {
    BANNER_TEXT_MAX,
    BANNER_TITLE_MAX,
    toNullableTrimmed,
} from '../../../util/banner';
import * as Styled from './Banner.styles';

export type BannerModalProps = {
    isOpen: boolean;
    banner: Banner | undefined;
    onCreate: (createBannerData: CreateBannerData) => void;
    onEdit: (createBannerData: CreateBannerData) => void;
    onCancel: () => void;
};

const BannerModal = ({
    isOpen,
    banner,
    onCreate,
    onEdit,
    onCancel,
}: BannerModalProps) => {
    const { t } = useTranslation();

    const initialValues: CreateBannerData = {
        title: banner?.title || '',
        text: banner?.text || '',
        titleEn: banner?.titleEn || '',
        textEn: banner?.textEn || '',
    };

    const validationSchema = Yup.object({
        title: Yup.string().max(
            BANNER_TITLE_MAX,
            t('banner-max-length', { max: BANNER_TITLE_MAX })
        ),
        text: Yup.string().max(
            BANNER_TEXT_MAX,
            t('banner-max-length', { max: BANNER_TEXT_MAX })
        ),
        titleEn: Yup.string().max(
            BANNER_TITLE_MAX,
            t('banner-max-length', { max: BANNER_TITLE_MAX })
        ),
        textEn: Yup.string().max(
            BANNER_TEXT_MAX,
            t('banner-max-length', { max: BANNER_TEXT_MAX })
        ),
    });

    const onSubmit = useCallback(
        (values: CreateBannerData) => {
            const createBannerData: CreateBannerData = {
                ...values,
                titleEn: toNullableTrimmed(values.titleEn),
                textEn: toNullableTrimmed(values.textEn),
            };
            if (banner) {
                onEdit(createBannerData);
            } else {
                onCreate(createBannerData);
            }
        },
        [banner, onCreate, onEdit]
    );

    const formik = useFormik<CreateBannerData>({
        initialValues,
        validationSchema,
        onSubmit,
    });

    return (
        <Styled.BannerContainer
            className="banner-modal"
            title={t(banner ? 'edit-banner' : 'create-banner')}
            isOpen={isOpen}
            onClose={onCancel}
        >
            <form onSubmit={formik.handleSubmit} className="banner-modal__form">
                <div className="banner-modal__form__fields">
                    <TextField
                        className="banner-modal__form__fields__title"
                        label={t('banner-title')}
                        name="title"
                        type="text"
                        value={formik.values.title}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        helperText={formik.errors.title}
                    />
                    <TextField
                        className="banner-modal__form__fields__text"
                        label={t('banner-text')}
                        name="text"
                        type="text"
                        multiline
                        rows={4}
                        value={formik.values.text}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        helperText={formik.errors.text}
                    />
                    <TextField
                        className="banner-modal__form__fields__title-en"
                        label={t('banner-title-en')}
                        name="titleEn"
                        type="text"
                        value={formik.values.titleEn}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        helperText={formik.errors.titleEn}
                    />
                    <TextField
                        className="banner-modal__form__fields__text-en"
                        label={t('banner-text-en')}
                        name="textEn"
                        type="text"
                        multiline
                        rows={4}
                        value={formik.values.textEn}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        helperText={formik.errors.textEn}
                    />
                </div>

                <div className="banner-modal__form__actions">
                    <Button
                        className="banner-modal__form__actions__cancel"
                        onClick={onCancel}
                    >
                        {t('back')}
                    </Button>
                    <Button
                        className="banner-modal__form__actions__confirm"
                        type="submit"
                        variant="contained"
                        disabled={!formik.isValid}
                    >
                        {t('confirm')}
                    </Button>
                </div>
            </form>
        </Styled.BannerContainer>
    );
};

export default BannerModal;
