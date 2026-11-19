import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    cleanup,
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
import {
    assessmentGrant,
    assessmentPatient
} from '../ApiConsultationRegistration/assessmentTestHelpers';
import ApiPatients from './ApiPatients';

beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
});

it('saltar a una página numerada conserva búsqueda y estado y cambiar el filtro vuelve a la primera', async () => {
    const requests: URL[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) => {
            const parsed = new URL(url);
            requests.push(parsed);
            return new Response(
                JSON.stringify({
                    data: [
                        { ...assessmentPatient, fullName: 'Paciente buscado' }
                    ],
                    meta: {
                        page: Number(parsed.searchParams.get('page')),
                        pageSize: 5,
                        total: 25
                    }
                })
            );
        })
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiPatients />
            </MemoryRouter>
        </QueryClientProvider>
    );
    await screen.findByText('Paciente buscado');
    await userEvent.click(screen.getByRole('button', { name: 'Archivados' }));
    await userEvent.type(
        screen.getByRole('searchbox', { name: 'Buscar pacientes' }),
        'Paciente'
    );
    await waitFor(() =>
        expect(requests.at(-1)?.searchParams.get('search')).toBe('Paciente')
    );
    const nav = await screen.findByRole('navigation', {
        name: 'Paginación de pacientes'
    });
    await userEvent.click(
        within(nav).getByRole('button', { name: 'Página 3' })
    );
    await waitFor(() =>
        expect(requests.at(-1)?.searchParams.get('page')).toBe('3')
    );
    expect(requests.at(-1)?.searchParams.get('archived')).toBe('true');
    expect(requests.at(-1)?.searchParams.get('search')).toBe('Paciente');
    await screen.findByText('Página 3 de 5');
    await userEvent.click(screen.getByRole('button', { name: 'Activos' }));
    await waitFor(() =>
        expect(requests.at(-1)?.searchParams.get('archived')).toBe('false')
    );
    expect(requests.at(-1)?.searchParams.get('page')).toBe('1');
});
