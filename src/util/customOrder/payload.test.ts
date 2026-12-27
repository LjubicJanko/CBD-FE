import { describe, expect, it } from 'vitest';
import { buildDraft } from '../../test/customOrderFixtures';
import { buildCreateRequest, buildEditRequest, buildFormData } from './payload';

const name = (key: string) => `name of ${key}`;

const readJson = (blob: Blob) =>
    new Promise<Record<string, unknown>>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(JSON.parse(String(reader.result)));
        reader.readAsText(blob);
    });

describe('Submitted payload', () => {
    it.each([
        ['template', 'TEMPLATE'],
        ['custom', 'CUSTOM'],
    ] as const)(
        'a %s order posts the order JSON part and the logo file',
        async (_type, designType) => {
            const logo = new File(['x'], 'logo.png', { type: 'image/png' });
            const reference = new File(['y'], 'ref.png', { type: 'image/png' });
            const form = buildFormData(
                buildCreateRequest(
                    buildDraft({ designType, brief: 'Blue waves' }),
                    name
                ),
                { logo, reference }
            );
            const part = form.get('order') as Blob;
            expect(part.type).toBe('application/json');
            const json = await readJson(part);
            const [design] = json.designs as Record<string, unknown>[];
            expect((form.get('logo') as File).name).toBe('logo.png');
            if (designType === 'TEMPLATE') {
                expect(json).not.toHaveProperty('designBrief');
                expect(design.templateKey).toBe('fb-classic-stripes');
                expect(design.templateName).toBe('name of fb-classic-stripes');
                expect(form.has('reference')).toBe(false);
            } else {
                expect(json.designBrief).toBe('Blue waves');
                expect(design).not.toHaveProperty('templateKey');
                expect(design).not.toHaveProperty('templateName');
                expect(form.has('reference')).toBe(true);
            }
        }
    );

    it('omits an empty name and number instead of sending ""', () => {
        const request = buildCreateRequest(
            buildDraft({
                entries: {
                    HOME_PLAYER: {
                        named: true,
                        rows: [{ id: '1', name: ' ', number: '', size: 'S' }],
                        quantities: {},
                    },
                },
            }),
            name
        );
        expect(request.designs[0].lines).toEqual([{ size: 'S', quantity: 1 }]);
    });

    it('sends the brief on edit only for a custom design and never files or templates', () => {
        const template = buildEditRequest(buildDraft());
        expect(template).not.toHaveProperty('designBrief');
        expect(template.printTeamName).toBe(false);
        expect(Object.keys(template.designs[0])).toEqual([
            'variant',
            'kitRole',
            'lines',
        ]);
        const custom = buildEditRequest(
            buildDraft({ designType: 'CUSTOM', brief: 'Waves' })
        );
        expect(custom.designBrief).toBe('Waves');
    });
});
