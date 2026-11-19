import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import ApiWorkspaceHome from './ApiWorkspaceHome';

const empty = {
    asOf: '2026-11-19T12:00:00.000Z',
    totals: {
        activePatients: 0,
        archivedPatients: 0,
        consultations: 0,
        withoutConsultations: 0,
        upcomingAppointments: 0
    },
    recentConsultations: [],
    upcomingAppointments: []
};
const renderHome = () =>
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiWorkspaceHome />
            </MemoryRouter>
        </QueryClientProvider>
    );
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
it('muestra ceros solo cuando el servidor confirma un espacio vacío', async () => {
    const fetcher = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(empty)));
    vi.stubGlobal('fetch', fetcher);
    renderHome();
    expect(
        await screen.findByText('Aún no hay consultas registradas.')
    ).toBeTruthy();
    expect(
        screen.getByText('No hay citas futuras programadas o confirmadas.')
    ).toBeTruthy();
    expect(
        screen
            .getByRole('link', { name: 'Registrar paciente' })
            .getAttribute('href')
    ).toBe('/dashboard/pacientes/nuevo');
    expect(String(fetcher.mock.calls[0][0])).toContain('/dashboard');
});
it('rechaza respuestas incompletas, sin fabricar ceros ni datos demo', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({ ...empty, totals: { activePatients: 2 } })
                )
            )
    );
    renderHome();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText('Pacientes activos')).toBeNull();
    expect(screen.queryByText(/Elena Ramos/)).toBeNull();
});
it('un fallo al actualizar oculta el resumen anterior y permite reintentar', async () => {
    const fetcher = vi
        .fn()
        .mockImplementationOnce(() =>
            Promise.resolve(new Response(JSON.stringify(empty)))
        )
        .mockImplementation(() =>
            Promise.resolve(new Response('{}', { status: 403 }))
        );
    vi.stubGlobal('fetch', fetcher);
    renderHome();
    await screen.findByText('Aún no hay consultas registradas.');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar resumen' }));
    await screen.findByRole('alert');
    expect(screen.queryByText('Pacientes activos')).toBeNull();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
});
it('presenta consultas y citas separadas y enlaza al detalle persistido', async () => {
    const id = '10000000-0000-4000-8000-000000000001';
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({
                        ...empty,
                        totals: {
                            ...empty.totals,
                            consultations: 1,
                            upcomingAppointments: 1
                        },
                        recentConsultations: [
                            {
                                id,
                                patientId: id,
                                reason: 'Consulta ficticia',
                                occurredAt: empty.asOf,
                                createdAt: empty.asOf,
                                patient: {
                                    fullName: 'Paciente consulta',
                                    archivedAt: empty.asOf
                                }
                            }
                        ],
                        upcomingAppointments: [
                            {
                                id,
                                patientId: id,
                                reason: 'Cita independiente',
                                startsAt: '2026-11-20T12:00:00.000Z',
                                endsAt: '2026-11-20T13:00:00.000Z',
                                status: 'confirmed',
                                timeZone: 'UTC',
                                patient: {
                                    fullName: 'Paciente cita',
                                    archivedAt: null
                                }
                            }
                        ]
                    })
                )
            )
    );
    renderHome();
    expect(
        (
            await screen.findByRole('link', {
                name: 'Paciente consulta · Archivado'
            })
        ).getAttribute('href')
    ).toBe(`/dashboard/consultas/${id}`);
    expect(screen.getByText('Cita independiente')).toBeTruthy();
    expect(screen.getByText('Confirmada')).toBeTruthy();
});
