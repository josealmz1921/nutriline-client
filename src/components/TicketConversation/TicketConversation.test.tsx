import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import { selectRecallOption } from '../DietaryRecall/recallTestHelpers';
import TicketConversation from './TicketConversation';

beforeEach(() => {
    queryClient.clear();
    acceptSession({
        ...assessmentGrant,
        user: {
            ...assessmentGrant.user,
            role: 'ADMIN',
            nutritionistProfile: null
        }
    });
});
afterEach(() => {
    cleanup();
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
const open = (admin = true) =>
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <TicketConversation
                    id="ticket-test"
                    admin={admin}
                    onClose={vi.fn()}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
it('asigna al administrador autenticado y guarda prioridad y estado con versión', async () => {
    const user = userEvent.setup();
    const changes: Record<string, unknown>[] = [];
    let ticket = {
        id: 'ticket-test',
        subject: 'Ticket de gestión',
        status: 'OPEN',
        priority: 'NORMAL',
        version: 1,
        assignedToId: null as string | null,
        assignedTo: null as { email: string } | null,
        nutritionist: {
            displayName: 'Ficticio',
            user: { email: 'nutri@example.invalid' }
        }
    };
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: RequestInit = {}) => {
            const path = new URL(url).pathname;
            if (init.method === 'PATCH') {
                const body = JSON.parse(String(init.body));
                changes.push(body);
                ticket = {
                    ...ticket,
                    ...body,
                    version: ticket.version + 1,
                    ...(body.assignedToId
                        ? { assignedTo: { email: 'admin@example.invalid' } }
                        : {})
                };
                return new Response(JSON.stringify(ticket));
            }
            return new Response(
                JSON.stringify(
                    path.endsWith('/messages') || path.endsWith('/events')
                        ? {
                              data: [],
                              meta: { total: 0, page: 1, pageSize: 10 }
                          }
                        : ticket
                )
            );
        })
    );
    open();
    await screen.findByRole('button', { name: 'Asignarme ticket' });
    await user.click(screen.getByRole('button', { name: 'Asignarme ticket' }));
    await screen.findByText('Responsable: admin@example.invalid');
    expect(changes[0]).toEqual({
        expectedVersion: 1,
        assignedToId: assessmentGrant.user.id
    });
    await selectRecallOption(user, 'Prioridad del ticket', 'Alta');
    await selectRecallOption(user, 'Estado del ticket', 'Resuelto');
    await user.click(
        screen.getByRole('button', { name: 'Guardar cambios del ticket' })
    );
    await waitFor(() => expect(changes).toHaveLength(2));
    expect(changes[1]).toEqual({
        expectedVersion: 2,
        status: 'RESOLVED',
        priority: 'HIGH'
    });
    expect(await screen.findByText(/Ticket finalizado/)).toBeTruthy();
    expect(screen.queryByLabelText('Responder al ticket')).toBeNull();
});
it('un ticket ajeno o inexistente no muestra conversación ni controles', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(
                    JSON.stringify({
                        error: { message: 'Ticket no encontrado' }
                    }),
                    { status: 404 }
                )
        )
    );
    open(false);
    expect(await screen.findByText('No pudimos cargar el ticket')).toBeTruthy();
    expect(screen.queryByLabelText('Responder al ticket')).toBeNull();
    expect(
        screen.queryByRole('button', { name: 'Asignarme ticket' })
    ).toBeNull();
});
