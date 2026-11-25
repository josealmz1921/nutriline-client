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
import MenuIngredients from './MenuIngredients';
import Input from '../Input';
import { emptyMenuPreparation } from '../DailyMenu/menuModel';

const response = (usableReference = true) => ({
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

function open(submit = vi.fn()) {
    render(
        <Form
            initialValues={{ rows: [emptyMenuPreparation()] }}
            onSubmit={submit}
        >
            <ArrayField name="rows">
                {() => (
                    <ArrayField.Items>
                        {({ name }) => (
                            <>
                                <Input
                                    identifier="name"
                                    id={`${name}.name`}
                                    label="Alimento o preparación"
                                />
                                <MenuIngredients id={`${name}-ingredients`} />
                            </>
                        )}
                    </ArrayField.Items>
                )}
            </ArrayField>
            <button type="submit">Guardar prueba</button>
        </Form>
    );
}

it('busca en la API y agrega un ingrediente con referencia y cantidad editable sin enviar nutrientes', async () => {
    const user = userEvent.setup();
    const fetcher = vi
        .fn()
        .mockImplementation(
            async () => new Response(JSON.stringify(response()))
        );
    vi.stubGlobal('fetch', fetcher);
    const submit = vi.fn();
    open(submit);
    expect(fetcher).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Buscar ingredientes'), 'manzana');
    await user.click(screen.getByRole('button', { name: 'Buscar alimentos' }));
    await user.click(
        await screen.findByRole('button', {
            name: 'Agregar ingrediente Manzana'
        })
    );
    expect(String(fetcher.mock.calls[0][0])).toContain('/foods?q=manzana');
    expect(
        (screen.getByLabelText('Alimento del ingrediente') as HTMLInputElement)
            .value
    ).toBe('Manzana');
    expect(
        (screen.getByLabelText('Cantidad del ingrediente') as HTMLInputElement)
            .value
    ).toBe('1');
    fireEvent.change(screen.getByLabelText('Cantidad del ingrediente'), {
        target: { value: '2,5' }
    });
    await user.click(screen.getByRole('button', { name: 'Guardar prueba' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.rows[0].ingredients).toEqual([
        {
            catalogId: '1231',
            catalogVersion: 'legacy-foods-2176-v1',
            name: 'Manzana',
            quantity: '2,5',
            unit: 'pieza'
        }
    ]);
});

it('no inventa cantidad o unidad cuando la referencia está incompleta', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify(response(false))))
    );
    open();
    await user.type(screen.getByLabelText('Buscar ingredientes'), 'manzana');
    await user.click(screen.getByRole('button', { name: 'Buscar alimentos' }));
    await user.click(
        await screen.findByRole('button', {
            name: 'Agregar ingrediente Manzana'
        })
    );
    expect(
        (screen.getByLabelText('Cantidad del ingrediente') as HTMLInputElement)
            .value
    ).toBe('');
    expect(screen.getByText(/agregado sin cantidad ni unidad/)).toBeTruthy();
});

it('conserva la captura manual sin sesión y no consulta el catálogo', () => {
    clearSession();
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    open();
    expect(
        screen.getByText(/Inicia sesión para buscar ingredientes/)
    ).toBeTruthy();
    expect(screen.getByLabelText('Alimento o preparación')).toBeTruthy();
    expect(fetcher).not.toHaveBeenCalled();
});

it('muestra errores de búsqueda y permite reintentar sin agregar alimentos ficticios', async () => {
    const user = userEvent.setup();
    const fetcher = vi
        .fn()
        .mockResolvedValueOnce(
            new Response(
                JSON.stringify({ error: { message: 'No disponible' } }),
                { status: 400 }
            )
        )
        .mockImplementation(
            async () => new Response(JSON.stringify(response()))
        );
    vi.stubGlobal('fetch', fetcher);
    open();
    await user.type(screen.getByLabelText('Buscar ingredientes'), 'manzana');
    await user.click(screen.getByRole('button', { name: 'Buscar alimentos' }));
    await user.click(
        await screen.findByRole('button', { name: 'Reintentar búsqueda' })
    );
    expect(
        await screen.findByRole('button', {
            name: 'Agregar ingrediente Manzana'
        })
    ).toBeTruthy();
    expect(screen.queryByLabelText('Alimento del ingrediente')).toBeNull();
});
