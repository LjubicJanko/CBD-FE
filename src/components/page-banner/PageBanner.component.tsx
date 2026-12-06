import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import BannerContext from '../../store/BannerProvider/Banner.context';
import { BannerLocation } from '../../types/Banner';
import { getLocalizedBanner } from '../../util/banner';
import * as Styled from './PageBanner.styles';

type PageBannerProps = { page: BannerLocation };

const PageBanner = ({ page }: PageBannerProps) => {
    const { activeBanner, dismissed, dismissBanner } =
        useContext(BannerContext);
    const { i18n } = useTranslation();

    if (!activeBanner || !activeBanner.activePages.includes(page)) return null;
    if (dismissed[page]) return null;

    const { title, text } = getLocalizedBanner(activeBanner, i18n.language);

    return (
        <Styled.PageBannerContainer className="banner">
            <h2>{title}</h2>
            <p>{text}</p>
            <button onClick={() => dismissBanner(page)}>X</button>
        </Styled.PageBannerContainer>
    );
};

export default PageBanner;
