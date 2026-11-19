import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import {
    archivePatientFixture as patient,
    archivedPatientFixture as archived
} from '../ApiPatientArchive/archiveTestFixtures';
import ApiPatientRecord from './ApiPatientRecord';

beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
});
it('archiva desde el expediente, conserva el historial y retira edición, nueva consulta y menú', async () => {
    const requests: { path: string; method: string }[] = [];
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
        const path = new URL(url).pathname;
        requests.push({ path, method: init.method ?? 'GET' });
        const body = path.endsWith('/archive')
            ? archived
            : path.endsWith('/consultations')
              ? {
                    data: [
                        {
                            id: '40000000-0000-4000-8000-000000000001',
                            occurredAt: '2026-11-19T12:00:00.000Z',
                            reason: 'Consulta histórica conservada'
                        }
                    ],
                    meta: { page: 1, pageSize: 5, total: 1 }
                }
              : path.endsWith('/menus')
                ? { data: [], meta: { page: 1, pageSize: 5, total: 0 } }
                : patient;
        return new Response(JSON.stringify(body));
    });
    vi.stubGlobal('fetch', fetcher);
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter
                initialEntries={[`/dashboard/pacientes/${patient.id}`]}
            >
                <Routes>
                    <Route
                        path="/dashboard/pacientes/:patientId"
                        element={<ApiPatientRecord />}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
    await screen.findByText('Consulta histórica conservada');
    expect(screen.getByRole('link', { name: 'Editar paciente' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Nueva consulta' })).toBeTruthy();
    expect(
        screen.getByRole('button', { name: 'Nuevo menú diario' })
    ).toBeTruthy();
    await userEvent.click(
        screen.getByRole('button', { name: 'Archivar paciente' })
    );
    const dialog = screen.getByRole('dialog');
    await userEvent.click(
        within(dialog).getByRole('button', {
            name: 'Confirmar y archivar paciente'
        })
    );
    await screen.findByText(/Paciente archivado en el servidor/);
    expect(
        screen.getByText('Archivado', { selector: 'header > span' })
    ).toBeTruthy();
    expect(screen.getByText('Consulta histórica conservada')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Editar paciente' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Nueva consulta' })).toBeNull();
    expect(
        screen.queryByRole('button', { name: 'Nuevo menú diario' })
    ).toBeNull();
    expect(requests.filter((item) => item.method !== 'GET')).toEqual([
        { path: `/api/v1/patients/${patient.id}/archive`, method: 'POST' }
    ]);
});
it('reactiva desde el expediente archivado sin modificar historial y recupera las acciones de trabajo', async () => {
    const writes: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: RequestInit) => {
            const path = new URL(url).pathname;
            if (init.method === 'POST') writes.push(path);
            const body = path.endsWith('/reactivate')
                ? { ...patient, updatedAt: '2026-11-19T14:00:00.000Z' }
                : path.endsWith('/consultations')
                  ? {
                        data: [
                            {
                                id: '40000000-0000-4000-8000-000000000001',
                                occurredAt: '2026-11-19T12:00:00.000Z',
                                reason: 'Consulta histórica conservada'
                            }
                        ],
                        meta: { page: 1, pageSize: 5, total: 1 }
                    }
                  : path.endsWith('/menus')
                    ? { data: [], meta: { page: 1, pageSize: 5, total: 0 } }
                    : archived;
            return new Response(JSON.stringify(body));
        })
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter
                initialEntries={[`/dashboard/pacientes/${patient.id}`]}
            >
                <Routes>
                    <Route
                        path="/dashboard/pacientes/:patientId"
                        element={<ApiPatientRecord />}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
    await screen.findByText('Consulta histórica conservada');
    expect(screen.queryByRole('link', { name: 'Editar paciente' })).toBeNull();
    await userEvent.click(
        screen.getByRole('button', { name: 'Reactivar paciente' })
    );
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y reactivar paciente' })
    );
    await screen.findByText(/Paciente reactivado en el servidor/);
    expect(
        screen.getByText('Activo', { selector: 'header > span' })
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Editar paciente' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Nueva consulta' })).toBeTruthy();
    expect(
        screen.getByRole('button', { name: 'Nuevo menú diario' })
    ).toBeTruthy();
    expect(screen.getByText('Consulta histórica conservada')).toBeTruthy();
    expect(writes).toEqual([`/api/v1/patients/${patient.id}/reactivate`]);
});
