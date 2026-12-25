import TouchAppOutlinedIcon from '@mui/icons-material/TouchAppOutlined';
import { CircularProgress } from '@mui/material';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import {
  OrderDetailsComponent,
  OrdersListComponent,
} from '../../components';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import * as Styled from './Dashboard.styles';
import DashboardHeader from '../../components/dashboard-header/DashboardHeader.component';
import { useOrderDeepLink } from '../../hooks/useOrderDeepLink';
import { useOrdersPaneScroll } from '../../hooks/useOrdersPaneScroll';

const DashboardPage = () => {
  const { t } = useTranslation();
  const { orders, selectedOrder, isLoading } = useContext(OrdersContext);
  const linkActivation = useOrderDeepLink();
  const ordersPaneRef = useOrdersPaneScroll(linkActivation);

  return (
    <Styled.DashboardContainer className="dashboard-page">
      <DashboardHeader />
      {isLoading && (
        <div className="loader-wrapper">
          <CircularProgress />
        </div>
      )}
      <div className="dashboard-page__body">
        <div className="orders-pane" ref={ordersPaneRef} tabIndex={0}>
          <OrdersListComponent />
        </div>
        {selectedOrder ? (
          <div className="details" key={selectedOrder.id}>
            <OrderDetailsComponent />
          </div>
        ) : (
          <div className="empty-details">
            {orders.length > 0 && (
              <>
                <TouchAppOutlinedIcon fontSize="large" />
                <p>{t('select-order-hint')}</p>
              </>
            )}
          </div>
        )}
      </div>
      {selectedOrder && <Styled.PageScrollLock />}
    </Styled.DashboardContainer>
  );
};

export default DashboardPage;
