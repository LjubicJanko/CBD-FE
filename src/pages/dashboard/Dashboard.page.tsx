import { CircularProgress } from '@mui/material';
import { useContext } from 'react';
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
  const { selectedOrder, isLoading } = useContext(OrdersContext);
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
        {selectedOrder && (
          <div className="details" key={selectedOrder.id} tabIndex={0}>
            <OrderDetailsComponent />
          </div>
        )}
      </div>
      {selectedOrder && <Styled.PageScrollLock />}
    </Styled.DashboardContainer>
  );
};

export default DashboardPage;
