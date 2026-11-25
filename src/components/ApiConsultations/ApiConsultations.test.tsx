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
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import ApiConsultations from './ApiConsultations';

const id = '40000000-0000-4000-8000-000000000001';
const patientId = '30000000-0000-4000-8000-000000000001';
const row = {
    id,
    patientId,
    occurredAt: '2026-11-19T06:00:00.000Z',
    reason: 'Seguimiento API',
    patient: { fullName: 'Paciente API', archivedAt: null }
};
const empty = {
    data: [],
    meta: { page: 1, pageSize: 5, total: 0 },
    summary: { patients: 0, archivedConsultations: 0 }
};
const page = {
    data: [row],
    meta: { page: 1, pageSize: 5, total: 1 },
    summary: { patients: 1, archivedConsultations: 0 }
};
const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });
const renderDirectory = () =>
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={['/dashboard/consultas']}>
                <Routes>
                    <Route
                        path="/dashboard/consultas"
                        element={<ApiConsultations />}
                    />
                    <Route
                        path="/dashboard/pacientes/:patientId/consultas/nueva"
                        element={<h1>Formulario de consulta</h1>}
                    />
                </Routes>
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

it('lee el historial real, distingue archivados y ofrece detalle en diálogo y expediente', async () => {
    const fetcher = vi.fn<(url: string) => Promise<Response>>(async () =>
        reply({
            ...page,
            data: [
                {
                    ...row,
                    patient: {
                        ...row.patient,
                        archivedAt: '2026-11-19T12:00:00.000Z'
                    }
                }
            ],
            summary: { patients: 1, archivedConsultations: 1 }
        })
    );
    vi.stubGlobal('fetch', fetcher);
    renderDirectory();
    expect(
        (
            await screen.findByRole('link', { name: 'Paciente API' })
        ).getAttribute('href')
    ).toBe(`/dashboard/pacientes/${patientId}`);
    expect(screen.getByText('Paciente archivado')).toBeTruthy();
    expect(
        screen
            .getByRole('button', { name: `Ver consulta ${id} de Paciente API` })
            .getAttribute('aria-haspopup')
    ).toBe('dialog');
    expect(screen.queryByText(/Historial ficticio/)).toBeNull();
    expect(screen.queryByText(/Previsualizar estados/)).toBeNull();
    expect(String(fetcher.mock.calls[0]?.[0])).toContain('/consultations?');
});
it('abre el detalle en diálogo, conserva filtros y devuelve foco al cerrar con Escape', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
            reply(
                new URL(url).pathname.endsWith(`/${id}`)
                    ? {
                          ...row,
                          notes: 'Nota guardada',
                          anthropometry: null,
                          calculations: []
                      }
                    : page
            )
        )
    );
    renderDirectory();
    const trigger = await screen.findByRole('button', {
        name: `Ver consulta ${id} de Paciente API`
    });
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', {
        name: 'Detalle de consulta guardada'
    });
    await within(dialog).findByText('Seguimiento API');
    const notes = within(dialog).getByRole('button', { name: 'Notas' });
    expect(notes.getAttribute('aria-expanded')).toBe('false');
    await user.click(notes);
    expect(within(dialog).getByText('Nota guardada')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(
        (screen.getByLabelText('Buscar consultas') as HTMLInputElement).value
    ).toBe('');
    await user.click(trigger);
    expect(
        await screen.findByRole('dialog', {
            name: 'Detalle de consulta guardada'
        })
    ).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cerrar formulario' }));
    expect(screen.queryByRole('dialog')).toBeNull();
});
it('pagina en servidor y reinicia página al buscar, filtrar y restablecer', async () => {
    const fetcher = vi.fn(async (url: string) => {
        const params = new URL(url).searchParams;
        const current = Number(params.get('page'));
        if (params.get('search')) return reply(empty);
        return reply({
            ...page,
            data: Array.from({ length: current === 1 ? 5 : 1 }, (_, i) => ({
                ...row,
                id: `40000000-0000-4000-8000-${String(current * 10 + i).padStart(12, '0')}`
            })),
            meta: { page: current, pageSize: 5, total: 6 }
        });
    });
    vi.stubGlobal('fetch', fetcher);
    renderDirectory();
    await screen.findByText('1–5 de 6 consultas');
    await userEvent.click(
        screen.getByRole('button', { name: 'Página siguiente' })
    );
    await screen.findByText('6–6 de 6 consultas');
    fireEvent.change(screen.getByLabelText('Buscar consultas'), {
        target: { value: 'sin coincidencias' }
    });
    await screen.findByText('No encontramos consultas con estos filtros.');
    const searched = new URL(fetcher.mock.calls.at(-1)![0]);
    expect(searched.searchParams.get('page')).toBe('1');
    expect(searched.searchParams.get('search')).toBe('sin coincidencias');
    await userEvent.click(
        screen.getByRole('button', { name: 'Restablecer filtros' })
    );
    await screen.findByText('1–5 de 6 consultas');
    await userEvent.click(
        screen.getByRole('combobox', { name: 'Estado del paciente' })
    );
    await userEvent.click(
        screen.getByRole('option', { name: 'Pacientes archivados' })
    );
    await waitFor(() =>
        expect(
            new URL(fetcher.mock.calls.at(-1)![0]).searchParams.get('status')
        ).toBe('archived')
    );
    await userEvent.click(
        screen.getByRole('combobox', { name: 'Ordenar por' })
    );
    await userEvent.click(screen.getByRole('option', { name: 'Más antiguas' }));
    await waitFor(() =>
        expect(
            new URL(fetcher.mock.calls.at(-1)![0]).searchParams.get('order')
        ).toBe('oldest')
    );
});
it('no solicita un rango invertido y envía fechas calendario sin conversión local', async () => {
    const fetcher = vi.fn<(url: string) => Promise<Response>>(async () =>
        reply(empty)
    );
    vi.stubGlobal('fetch', fetcher);
    renderDirectory();
    await screen.findByText('Aún no hay consultas guardadas.');
    fireEvent.change(screen.getByLabelText('Desde'), {
        target: { value: '2026-11-19' }
    });
    await waitFor(() =>
        expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain(
            'fromDate=2026-11-19'
        )
    );
    const calls = fetcher.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Hasta'), {
        target: { value: '2026-11-18' }
    });
    expect(await screen.findByRole('alert')).toHaveProperty(
        'textContent',
        'La fecha Desde no puede ser posterior a Hasta.'
    );
    expect(fetcher).toHaveBeenCalledTimes(calls);
    fireEvent.change(screen.getByLabelText('Hasta'), {
        target: { value: '2026-11-19' }
    });
    await waitFor(() =>
        expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain(
            'toDate=2026-11-19'
        )
    );
});
it('muestra errores sin fixtures ni ceros fabricados y permite reintentar', async () => {
    const fetcher = vi
        .fn()
        .mockImplementationOnce(async () =>
            reply({ error: { message: 'Error de consulta' } }, 403)
        )
        .mockImplementation(async () => reply(empty));
    vi.stubGlobal('fetch', fetcher);
    renderDirectory();
    await screen.findByRole('heading', {
        name: 'No pudimos cargar las consultas'
    });
    expect(screen.queryByRole('definition')).toBeNull();
    expect(screen.queryByText('Aún no hay consultas guardadas.')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await screen.findByText('Aún no hay consultas guardadas.');
});
it('rechaza respuestas incompletas en vez de presentar un historial parcial', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => reply({ ...page, summary: undefined }))
    );
    renderDirectory();
    await screen.findByText(
        'El historial recibido es incompleto o incompatible. No se mostrarán resultados parciales.'
    );
    expect(screen.queryByRole('link', { name: 'Paciente API' })).toBeNull();
});
it('Nueva consulta busca pacientes activos sin escrituras automáticas', async () => {
    const fetcher = vi.fn(async (url: string) =>
        String(url).includes('/patients?')
            ? reply({
                  data: [
                      {
                          id: patientId,
                          fullName: 'Paciente para consulta',
                          archivedAt: null
                      }
                  ],
                  meta: { page: 1, pageSize: 5, total: 1 }
              })
            : reply(empty)
    );
    vi.stubGlobal('fetch', fetcher);
    renderDirectory();
    await screen.findByText('Aún no hay consultas guardadas.');
    expect(
        fetcher.mock.calls.every(([url]) => !url.includes('/patients?'))
    ).toBe(true);
    await userEvent.click(
        screen.getByRole('button', { name: 'Nueva consulta' })
    );
    const dialog = screen.getByRole('dialog');
    await within(dialog).findByRole('button', {
        name: /Paciente para consulta/
    });
    expect(String(fetcher.mock.calls.at(-1)![0])).toContain('archived=false');
    fireEvent.change(within(dialog).getByLabelText('Buscar paciente activo'), {
        target: { value: 'Paciente' }
    });
    await waitFor(() =>
        expect(String(fetcher.mock.calls.at(-1)![0])).toContain(
            'search=Paciente'
        )
    );
    await userEvent.click(
        await within(dialog).findByRole('button', {
            name: /Paciente para consulta/
        })
    );
    await screen.findByRole('heading', { name: 'Formulario de consulta' });
});
