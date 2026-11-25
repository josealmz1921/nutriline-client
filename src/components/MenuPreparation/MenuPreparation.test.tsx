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
import {
    emptyMenuPreparation,
    type MenuPreparation as Preparation
} from '../DailyMenu/menuModel';
import MenuPreparation from './MenuPreparation';

const result = (usableReference = true) => ({
    data: [
        {
            id: '1231',
            name: 'Manzana',
            quantity: '1',
            fraction: '1',
            unit: 'pieza',
            group: 'FRUTAS',
            usableReference
        }
    ],
    meta: {
        total: 1,
        page: 1,
        pageSize: 10,
        catalogVersion: 'legacy-foods-2176-v1',
        warning: 'Referencia histórica'
    }
});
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

function open(initial: Preparation = emptyMenuPreparation(), submit = vi.fn()) {
    render(
        <Form
            initialValues={{ rows: [initial] }}
            onSubmit={submit}
        >
            <ArrayField name="rows">
                {() => (
                    <ArrayField.Items>
                        {({ name }) => (
                            <MenuPreparation
                                name={name}
                                context="Preparación de prueba"
                            />
                        )}
                    </ArrayField.Items>
                )}
            </ArrayField>
            <button type="submit">Guardar prueba</button>
        </Form>
    );
}

it('autocompleta los tres campos de la misma fila usando Informed, sin agregar ingredientes', async () => {
    const user = userEvent.setup();
    const fetcher = vi.fn(async () => new Response(JSON.stringify(result())));
    vi.stubGlobal('fetch', fetcher);
    const submit = vi.fn();
    open(emptyMenuPreparation(), submit);
    const input = screen.getByRole('combobox', {
        name: 'Alimento o preparación'
    });
    await user.type(input, 'man');
    expect(fetcher).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('option', { name: /Manzana/ }));
    expect((input as HTMLInputElement).value).toBe('Manzana');
    expect((screen.getByLabelText('Cantidad') as HTMLInputElement).value).toBe(
        '1'
    );
    expect(screen.getByRole('combobox', { name: 'Unidad' }).textContent).toBe(
        'Pieza'
    );
    expect(screen.queryByLabelText('Alimento del ingrediente')).toBeNull();
    fireEvent.change(screen.getByLabelText('Cantidad'), {
        target: { value: '2,5' }
    });
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.rows[0]).toMatchObject({
        name: 'Manzana',
        quantity: '2,5',
        unit: 'pieza'
    });
    expect(submit.mock.calls[0][0].values.rows[0].ingredients ?? []).toEqual(
        []
    );
});

it('selecciona con teclado y sustituye una unidad personalizada sin dejar Otra activa', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify(result())))
    );
    open();
    await user.click(screen.getByRole('combobox', { name: 'Unidad' }));
    await user.click(screen.getByRole('option', { name: 'Otra…' }));
    await user.type(screen.getByLabelText('Especifica la unidad'), 'tarro');
    const input = screen.getByRole('combobox', {
        name: 'Alimento o preparación'
    });
    await user.type(input, 'man');
    await screen.findByRole('option', { name: /Manzana/ });
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect((input as HTMLInputElement).value).toBe('Manzana');
    expect(screen.queryByLabelText('Especifica la unidad')).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Unidad' }).textContent).toBe(
        'Pieza'
    );
});

it('una referencia incompleta deja cantidad y unidad vacías para captura manual', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify(result(false))))
    );
    open({ ...emptyMenuPreparation(), quantity: '2', unit: 'taza' });
    await user.type(
        screen.getByRole('combobox', { name: 'Alimento o preparación' }),
        'man'
    );
    await user.click(await screen.findByRole('option', { name: /Manzana/ }));
    expect((screen.getByLabelText('Cantidad') as HTMLInputElement).value).toBe(
        ''
    );
    expect(
        screen.getByRole('combobox', { name: 'Unidad' }).textContent
    ).toContain('Selecciona');
    expect(
        screen.getByText(
            'Referencia incompleta: completa cantidad y unidad manualmente.'
        )
    ).toBeTruthy();
});

it('admite preparación libre y conserva cantidad y unidad si no se selecciona una sugerencia', async () => {
    clearSession();
    const user = userEvent.setup();
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const submit = vi.fn();
    open({ ...emptyMenuPreparation(), quantity: '2', unit: 'taza' }, submit);
    await user.type(
        screen.getByRole('combobox', { name: 'Alimento o preparación' }),
        'Mi preparación libre'
    );
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.rows[0]).toMatchObject({
        name: 'Mi preparación libre',
        quantity: '2',
        unit: 'taza'
    });
    expect(fetcher).not.toHaveBeenCalled();
});

it('conserva ingredientes anteriores y no muestra la búsqueda adicional de ingredientes', async () => {
    const submit = vi.fn();
    const ingredient = {
        catalogId: '1231',
        catalogVersion: 'legacy-foods-2176-v1',
        name: 'Manzana',
        quantity: '0,5',
        unit: 'pieza'
    };
    open(
        {
            ...emptyMenuPreparation(),
            name: 'Ensalada',
            quantity: '1',
            unit: 'taza',
            ingredients: [ingredient]
        },
        submit
    );
    expect(
        (
            (await screen.findByLabelText(
                'Alimento del ingrediente'
            )) as HTMLInputElement
        ).value
    ).toBe('Manzana');
    expect(screen.queryByLabelText('Buscar ingredientes')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.rows[0].ingredients).toEqual([
        ingredient
    ]);
});
it('muestra carga y sin resultados sin sustituir una preparación libre', async () => {
    const user = userEvent.setup();
    let finish!: (value: Response) => void;
    const fetcher = vi.fn(
        () =>
            new Promise<Response>((resolve) => {
                finish = resolve;
            })
    );
    vi.stubGlobal('fetch', fetcher);
    open();
    const input = screen.getByRole('combobox', {
        name: 'Alimento o preparación'
    });
    await user.type(input, 'Mi receta');
    expect(screen.getByText('Buscando alimentos…')).toBeTruthy();
    await waitFor(() => expect(fetcher).toHaveBeenCalledOnce());
    finish(
        new Response(
            JSON.stringify({
                data: [],
                meta: {
                    total: 0,
                    page: 1,
                    pageSize: 10,
                    catalogVersion: 'legacy-foods-2176-v1'
                }
            })
        )
    );
    await waitFor(() =>
        expect(screen.queryByText('Buscando alimentos…')).toBeNull()
    );
    expect(screen.queryAllByText(/Sin resultados/).length).toBeGreaterThan(0);
    expect((input as HTMLInputElement).value).toBe('Mi receta');
});

it('muestra errores del catálogo sin borrar los campos ni usar alimentos ficticios', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(
                    JSON.stringify({
                        error: {
                            message: 'Catálogo temporalmente no disponible'
                        }
                    }),
                    { status: 400 }
                )
        )
    );
    open({ ...emptyMenuPreparation(), quantity: '2', unit: 'taza' });
    await user.type(
        screen.getByRole('combobox', { name: 'Alimento o preparación' }),
        'Mi receta'
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
        'Catálogo temporalmente no disponible'
    );
    expect(screen.queryByRole('option')).toBeNull();
    expect((screen.getByLabelText('Cantidad') as HTMLInputElement).value).toBe(
        '2'
    );
    expect(screen.getByRole('combobox', { name: 'Unidad' }).textContent).toBe(
        'Taza'
    );
});
