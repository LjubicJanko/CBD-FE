import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Order } from '../../types/Order';
import { privileges } from '../../util/util';
import OrderDetails from './OrderDetails.component';

const OpenOrder = ({ id }: { id: number }) => {
    const { setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return null;
};

const contactInfo = {
    fullName: 'Petar Petrovic',
    phoneNumber: '0601234567',
    address: 'Bulevar 1',
    city: 'Novi Sad',
    zipCode: '21000',
};

const renderOrderDetails = (
    order: Order,
    options: { privileges: string[]; roles?: string[] }
) => {
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [order] })
    );
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
            <OrderDetails />
        </OrdersProvider>,
        { ...options, url: '/dashboard' }
    );
};

const panelIds = () =>
    screen
        .getAllByRole('tabpanel', { hidden: true })
        .map((panel) => panel.id);

const DESKTOP = { device: 'desktop', width: 1280 };
const MOBILE = { device: 'mobile', width: 360 };

afterEach(() => {
    vi.unstubAllGlobals();
});

describe.each([DESKTOP, MOBILE])(
    'Order details contact data on $device',
    ({ device, width }) => {
        const isMobile = device === MOBILE.device;
        const sectionRole = isMobile ? 'option' : 'tab';

        const showSections = async () => {
            vi.stubGlobal('innerWidth', width);
            const user = userEvent.setup();
            const openList = async () => {
                if (isMobile) {
                    await user.click(await screen.findByRole('combobox'));
                } else {
                    await screen.findByRole('tablist');
                }
            };
            return { user, openList };
        };

        it('A non-admin is offered neither the contact section nor its form', async () => {
            const { openList } = await showSections();
            renderOrderDetails(buildOrder(), {
                privileges: [
                    privileges.ORDER_INFO_EDIT,
                    privileges.PAYMENT_ADD,
                ],
            });
            await screen.findByText(/TRACK-42/, {
                selector: '.order-details__header__tracking-id--full',
            });

            expect(panelIds()).toEqual([
                'simple-tabpanel-0',
                'simple-tabpanel-1',
                'simple-tabpanel-2',
            ]);
            expect(
                screen.queryByRole('textbox', { name: 'Full name' })
            ).not.toBeInTheDocument();

            await openList();

            expect(
                screen.getAllByRole(sectionRole).map((s) => s.textContent)
            ).toEqual(['Information', 'Change history', 'Payments']);
        });

        it.each([
            { payments: 'without', granted: [] },
            { payments: 'with', granted: [privileges.PAYMENT_ADD] },
        ])(
            'An admin $payments the payment privilege reads the contact data',
            async ({ granted }) => {
                const { user, openList } = await showSections();
                renderOrderDetails(buildOrder({ contactInfo }), {
                    privileges: granted,
                    roles: ['company_admin'],
                });

                await openList();
                await user.click(
                    screen.getByRole(sectionRole, { name: 'Contact info' })
                );

                expect(screen.getByRole('tabpanel')).toHaveAttribute(
                    'id',
                    'simple-tabpanel-3'
                );
                expect(screen.getByRole('tabpanel')).toHaveTextContent(
                    'Petar Petrovic'
                );
            }
        );

        it('An admin who may edit orders gets the contact form', async () => {
            const { user, openList } = await showSections();
            renderOrderDetails(buildOrder({ contactInfo }), {
                privileges: [privileges.ORDER_INFO_EDIT],
                roles: ['company_admin'],
            });

            await openList();
            await user.click(
                screen.getByRole(sectionRole, { name: 'Contact info' })
            );

            expect(
                screen.getByRole('textbox', { name: 'Full name' })
            ).toHaveValue('Petar Petrovic');
        });
    }
);
