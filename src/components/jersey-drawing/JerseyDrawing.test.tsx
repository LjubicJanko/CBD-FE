import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findTemplate } from '../../util/jersey/templates';
import JerseyDrawing from './JerseyDrawing.component';

const template = findTemplate('fb-classic-stripes')!;

const logoOn = (side: 'front' | 'back') =>
    render(
        <JerseyDrawing
            look={{ sport: 'FOOTBALL', template }}
            side={side}
            label={side}
            logoUrl="blob:logo"
        />
    ).container.querySelector('image');

describe('Logo position on the flat drawings', () => {
    it('is on the front at the position of the template', () => {
        const logo = logoOn('front');
        const { x, y, size } = template.logo;
        expect(logo).toHaveAttribute('x', String(x - size / 2));
        expect(logo).toHaveAttribute('y', String(y - size / 2));
    });

    it('is not on the back', () => {
        expect(logoOn('back')).toBeNull();
    });
});
