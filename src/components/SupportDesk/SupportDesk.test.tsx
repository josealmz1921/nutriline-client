import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import SupportDesk from './SupportDesk';

const id = '40000000-0000-4000-8000-000000000001';
const ticket = {
    id,
    nutritionistId: assessmentGrant.user.nutritionistProfile!.id,
    subject: 'Error de prueba',
    category: 'ERROR',
    status: 'OPEN',
    priority: 'NORMAL',
    version: 1,
    assignedToId: null,
    assignedTo: null,
    paymentId: null,
    nutritionist: {
        displayName: 'Profesional ficticio',
        user: { email: 'test@example.invalid' }
    }
};
const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });
beforeEach(() => {
    queryClient.clear();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
const open = () =>
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <SupportDesk />
            </MemoryRouter>
        </QueryClientProvider>
    );
it('con tres activos bloquea crear pero permite responder, cerrar y liberar lugar', async () => {
    const user = userEvent.setup();
    let active = 3;
    let status = 'OPEN';
    const writes: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: RequestInit = {}) => {
            const path = new URL(url).pathname;
            if (init.method === 'POST') {
                writes.push(path);
                if (path.endsWith('/close')) {
                    active = 2;
                    status = 'CLOSED';
                    return reply({ ...ticket, status, version: 2 });
                }
                return reply({ id: 'reply-id' });
            }
            if (path.endsWith('/messages') || path.endsWith('/events'))
                return reply({
                    data: [],
                    meta: { total: 0, page: 1, pageSize: 10 }
                });
            if (path.endsWith(`/${id}`)) return reply({ ...ticket, status });
            return reply({
                data: [{ ...ticket, status }],
                meta: {
                    total: 1,
                    page: 1,
                    pageSize: 10,
                    activeCount: active,
                    activeLimit: 3
                }
            });
        })
    );
    open();
    await screen.findByText(/3 de 3 tickets activos/);
    expect(
        (
            screen.getByRole('button', {
                name: 'Nuevo ticket'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: /Error de prueba/ }));
    const dialog = screen.getByRole('dialog', {
        name: 'Conversación de soporte'
    });
    await within(dialog).findByLabelText('Responder al ticket');
    fireEvent.change(screen.getByLabelText('Responder al ticket'), {
        target: { value: 'Respuesta de prueba' }
    });
    await user.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
    await waitFor(() =>
        expect(writes.some((path) => path.endsWith('/messages'))).toBe(true)
    );
    await user.click(
        screen.getByRole('button', { name: 'Cerrar ticket y liberar espacio' })
    );
    await within(dialog).findByText(/Ticket finalizado/);
    await user.click(
        within(dialog).getByRole('button', { name: 'Cerrar formulario' })
    );
    await screen.findByText(/2 de 3 tickets activos/);
    expect(
        (
            screen.getByRole('button', {
                name: 'Nuevo ticket'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(false);
});
it('valida el formulario y reutiliza la referencia ante un envío fallido', async () => {
    const user = userEvent.setup();
    const requests: Record<string, unknown>[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string, init: RequestInit = {}) => {
            if (init.method === 'POST') {
                requests.push(JSON.parse(String(init.body)));
                return reply(
                    { error: { message: 'Error temporal de prueba' } },
                    503
                );
            }
            return reply({
                data: [],
                meta: {
                    total: 0,
                    page: 1,
                    pageSize: 10,
                    activeCount: 0,
                    activeLimit: 3
                }
            });
        })
    );
    open();
    await screen.findByText(/0 de 3 tickets activos/);
    await user.click(screen.getByRole('button', { name: 'Nuevo ticket' }));
    await user.click(screen.getByRole('button', { name: 'Enviar ticket' }));
    expect(await screen.findByText(/Escribe un asunto/)).toBeTruthy();
    expect(requests).toHaveLength(0);
    await user.type(
        screen.getByLabelText('Asunto del ticket'),
        'Error de prueba'
    );
    await user.type(
        screen.getByLabelText('Describe tu duda o error'),
        'Descripción de prueba'
    );
    await user.click(screen.getByRole('button', { name: 'Enviar ticket' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Enviar ticket' }));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[0].clientRequestId).toBe(requests[1].clientRequestId);
    expect(requests[0]).not.toHaveProperty('nutritionistId');
});
it('un error de carga no se interpreta como cero activos ni permite crear', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
            reply({ error: { message: 'Servicio no disponible' } }, 403)
        )
    );
    open();
    expect(
        await screen.findByText('No pudimos cargar los tickets')
    ).toBeTruthy();
    expect(
        (
            screen.getByRole('button', {
                name: 'Nuevo ticket'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
});
