import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildOrder } from '../../../../test/orderFixtures';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import OrderInfoOverview from './OrderInfoOverview.component';

describe('Active orders management: missing expected completion date', () => {
    it('A missing expected completion date shows "Not set" (order info overview)', () => {
        renderWithProviders(
            <OrderInfoOverview
                selectedOrder={buildOrder({
                    executionStatus: 'PAUSED',
                    plannedEndingDate: null,
                })}
            />
        );

        expect(screen.getByText('Not set')).toBeInTheDocument();
    });
});
