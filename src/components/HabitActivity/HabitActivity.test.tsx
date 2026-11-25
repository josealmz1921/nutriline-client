import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrayField, Form } from 'informed';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { queryClient } from '../../api/queryClient';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import HabitActivity from './HabitActivity';
import Input from '../Input';

beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
    queryClient.clear();
});
afterEach(() => {
    cleanup();
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
const response = {
    data: [
        {
            id: '2150',
            name: 'Yoga Hatha',
            category: 'Acondicionamiento',
            met: '2.5'
        }
    ],
    meta: { catalogVersion: 'legacy-activities-822-v1' }
};
function open(submit = vi.fn()) {
    render(
        <Form
            initialValues={{
                habits: {
                    availability: 'captured',
                    activityStatus: 'captured'
                },
                rows: [
                    {
                        name: '',
                        met: '',
                        source: '',
                        duration: '30',
                        unit: 'minutes'
                    },
                    {
                        name: 'Otra actividad',
                        met: '4',
                        source: 'Manual',
                        duration: '10',
                        unit: 'minutes'
                    }
                ]
            }}
            onSubmit={submit}
        >
            <Input identifier="habits.availability" type="hidden" />
            <Input identifier="habits.activityStatus" type="hidden" />
            <ArrayField name="rows">
                {() => (
                    <ArrayField.Items>
                        {({ name, index }) => (
                            <HabitActivity
                                name={name}
                                index={index}
                            />
                        )}
                    </ArrayField.Items>
                )}
            </ArrayField>
            <button type="submit">Guardar prueba</button>
        </Form>
    );
}
it('busca con debounce y selecciona con teclado sin añadir filas ni cambiar duración, unidad u otra actividad', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    const fetcher = vi.fn(async () => new Response(JSON.stringify(response)));
    vi.stubGlobal('fetch', fetcher);
    open(submit);
    const input = screen.getByRole('combobox', { name: 'Actividad · 1' });
    await user.type(input, 'yoga');
    expect(fetcher).not.toHaveBeenCalled();
    await screen.findByRole('option', { name: /Yoga Hatha/ });
    await user.keyboard('{ArrowDown}{Enter}');
    expect((input as HTMLInputElement).value).toBe('Yoga Hatha');
    expect(
        (
            screen.getByLabelText(
                'MET (opcional) · Actividad 1'
            ) as HTMLInputElement
        ).value
    ).toBe('2.5');
    expect(
        (
            screen.getByLabelText(
                'Fuente del MET · Actividad 1'
            ) as HTMLInputElement
        ).value
    ).toContain('2150 · legacy-activities-822-v1');
    fireEvent.change(screen.getByLabelText('MET (opcional) · Actividad 1'), {
        target: { value: '3' }
    });
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.rows).toMatchObject([
        { name: 'Yoga Hatha', met: '3', duration: '30', unit: 'minutes' },
        { name: 'Otra actividad', met: '4', source: 'Manual', duration: '10' }
    ]);
    expect(submit.mock.calls[0][0].values.rows).toHaveLength(2);
});
it('permite captura libre sin sesión y conserva validación del nombre', async () => {
    clearSession();
    const user = userEvent.setup();
    const submit = vi.fn();
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    open(submit);
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    expect(await screen.findByText('Indica la actividad.')).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
    await user.type(
        screen.getByRole('combobox', { name: 'Actividad · 1' }),
        'Actividad libre'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(fetcher).not.toHaveBeenCalled();
});
it('sin coincidencias conserva la entrada manual y no inventa un MET', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () => new Response(JSON.stringify({ ...response, data: [] }))
        )
    );
    const user = userEvent.setup();
    open();
    await user.type(
        screen.getByRole('combobox', { name: 'Actividad · 1' }),
        'Sin coincidencia'
    );
    await waitFor(() =>
        expect(
            screen.getAllByText(
                'Sin resultados. Puedes conservar la actividad libre.'
            ).length
        ).toBeGreaterThan(0)
    );
    expect(
        (
            screen.getByLabelText(
                'MET (opcional) · Actividad 1'
            ) as HTMLInputElement
        ).value
    ).toBe('');
});
