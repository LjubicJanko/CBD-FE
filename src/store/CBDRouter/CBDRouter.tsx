import {
  AttendanceScanPage,
  DashboardPage,
  HomePage,
  IdTrackingPage,
  LoginPage,
  NotificationsPage,
  ProfilePage,
} from '../../pages';
import {
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom';
import PrivateRouteWrapper from './PrivateRouteWrapper';
import { isAuthenticated } from './helpers';
import { HeaderComponent } from '../../components';
import OrdersProvider from '../OrdersProvider/Orders.provider';
import ErrorPage from './error/ErrorPage';
import ProtectedRoute from './ProtectedRoute';
import FeatureRoute from './FeatureRoute';
import SuperadminRoute from './SuperadminRoute';
import AdminRoute from './AdminRoute';
import TenantContextRequired from './TenantContextRequired';
import { privileges } from '../../util/util';
import { Feature } from '../../util/features';
import OrderExtensionPage from '../../pages/order-еxtension/OrderExtension.page';
import PublicFooter from '../../components/public-footer/PublicFooter.component';
import BannerProvider from '../BannerProvider';
import AttendanceProvider from '../AttendanceProvider';
import NotificationsProvider from '../NotificationsProvider';
import React, { lazy, Suspense } from 'react';
import { CircularProgress } from '@mui/material';

const ReportsPage = lazy(() => import('../../pages/reports/Reports.page'));
const ReportsPaymentsPage = lazy(
  () => import('../../pages/reports-payments/ReportsPayments.page')
);
const PlatformPage = lazy(() => import('../../pages/platform/Platform.page'));
const AttendanceHubPage = lazy(
  () => import('../../pages/attendance/AttendanceHub.page')
);
const SelectTenantPage = lazy(
  () => import('../../pages/select-tenant/SelectTenant.page')
);
const CreateOrderPage = lazy(
  () => import('../../pages/create-order/CreateOrder.page')
);
const CustomOrderPage = lazy(
  () => import('../../pages/custom-order/CustomOrder.page')
);

const RouteFallback: React.FC = () => (
  <div
    style={{
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '4rem 0',
    }}
  >
    <CircularProgress />
  </div>
);

const PrivateLayout: React.FC = () => {
  return (
    <BannerProvider>
      <AttendanceProvider>
        <NotificationsProvider>
          <HeaderComponent />
          <main>
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </main>
        </NotificationsProvider>
      </AttendanceProvider>
    </BannerProvider>
  );
};

const PublicLayout: React.FC = () => {
  return (
    <BannerProvider>
      <HeaderComponent />
      <main>
        <Outlet />
      </main>
      <PublicFooter />
    </BannerProvider>
  );
};

const CBDRouter: React.FC = (): JSX.Element => {
  const router = createBrowserRouter(
    createRoutesFromElements(
      <>
        <Route element={<PublicLayout />}>
          <Route
            index
            element={<HomePage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="track"
            element={<IdTrackingPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="track/:tenantSlug"
            element={<IdTrackingPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="track/:tenantSlug/:trackingId"
            element={<IdTrackingPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="order-extension"
            element={<OrderExtensionPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="order-extension/:tenantSlug"
            element={<OrderExtensionPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="custom-order/:tenantSlug"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CustomOrderPage />
              </Suspense>
            }
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="attendance/scan/:tenantSlug/:token"
            element={<AttendanceScanPage />}
          />
          <Route
            path="login"
            element={<LoginPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path="login/:tenantSlug"
            element={<LoginPage />}
            loader={async () => await isAuthenticated()}
          />
          <Route
            path=":tenantSlug"
            element={<HomePage />}
            loader={async () => await isAuthenticated()}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
        <Route path="/" element={<PrivateLayout />}>
          <Route element={<PrivateRouteWrapper />} errorElement={<ErrorPage />}>
            <Route element={<SuperadminRoute />}>
              <Route path="select-tenant" element={<SelectTenantPage />} />
              <Route path="platform" element={<PlatformPage />} />
            </Route>
            <Route element={<TenantContextRequired />}>
              <Route
                element={<FeatureRoute requiredFeature={Feature.ORDERS} />}
              >
                <Route
                  path="dashboard"
                  element={
                    <OrdersProvider>
                      <DashboardPage />
                    </OrdersProvider>
                  }
                />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route
                  element={
                    <ProtectedRoute
                      requiredPrivilege={privileges.ORDER_CREATE}
                    />
                  }
                >
                  <Route path="createOrder" element={<CreateOrderPage />} />
                </Route>
              </Route>
              <Route path="profile" element={<ProfilePage />} />
              <Route
                element={<FeatureRoute requiredFeature={Feature.REPORTS} />}
              >
                <Route path="reports" element={<ReportsPage />} />
                <Route element={<AdminRoute />}>
                  <Route
                    path="reports/payments"
                    element={<ReportsPaymentsPage />}
                  />
                </Route>
              </Route>
              <Route
                element={<FeatureRoute requiredFeature={Feature.ATTENDANCE} />}
              >
                <Route path="attendance" element={<AttendanceHubPage />} />
                <Route
                  path="attendance-admin"
                  element={<Navigate to="/attendance" replace />}
                />
                <Route
                  path="locations"
                  element={<Navigate to="/attendance" replace />}
                />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </>
    )
  );

  return <RouterProvider router={router} />;
};

export default CBDRouter;
