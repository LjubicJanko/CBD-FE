import {
    act,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildDraft } from '../../test/customOrderFixtures';
import { previewLook } from '../../util/jersey/previewLook';
import JerseyPreview from './JerseyPreview.component';

const scene = {
    update: vi.fn(),
    turnTo: vi.fn(),
    rotate: vi.fn(),
    dispose: vi.fn(),
};

const createJerseyScene = vi.fn<
    (
        container: HTMLElement,
        options: { onLost: () => void }
    ) => Promise<typeof scene>
>(() => Promise.resolve(scene));

vi.mock('./jerseyScene', () => ({
    createJerseyScene: (
        container: HTMLElement,
        options: { onLost: () => void }
    ) => createJerseyScene(container, options),
}));

describe('3D preview', () => {
    beforeEach(() => Object.values(scene).forEach((spy) => spy.mockClear()));

    it('turns by arrow keys, dragging and the Front and Back buttons, and is disposed on unmount', async () => {
        const look = previewLook(buildDraft(), 'HOME_PLAYER', 0);
        const { unmount } = render(<JerseyPreview look={look} />);
        await waitFor(() =>
            expect(scene.update).toHaveBeenCalledWith(look, null)
        );
        const stage = screen.getByRole('img');
        stage.setPointerCapture = () => {};

        fireEvent.keyDown(stage, { key: 'ArrowLeft' });
        fireEvent.pointerDown(stage, { clientX: 10, pointerId: 1 });
        fireEvent.pointerMove(stage, { clientX: 30, pointerId: 1 });
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        fireEvent.click(screen.getByRole('button', { name: 'Front' }));

        expect(scene.rotate).toHaveBeenCalledTimes(2);
        expect(scene.turnTo.mock.calls).toEqual([[Math.PI], [0]]);
        expect(stage.getAttribute('aria-label')).toContain('Classic stripes');
        unmount();
        expect(scene.dispose).toHaveBeenCalledTimes(1);
    });

    it('falls back to the flat drawings when the WebGL context is lost', async () => {
        const look = previewLook(buildDraft(), 'HOME_PLAYER', 0);
        render(<JerseyPreview look={look} />);
        await waitFor(() => expect(scene.update).toHaveBeenCalled());

        act(() => createJerseyScene.mock.lastCall![1].onLost());

        expect(screen.getByRole('img', { name: /Front$/ })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: /Back$/ })).toBeInTheDocument();
    });
});
