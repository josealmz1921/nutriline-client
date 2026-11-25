import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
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
import { savedConsultationFixture } from '../SavedConsultationPdf/savedConsultationTestFixtures';

beforeEach(() => {
    queryClient.clear();
    clearSession();
    acceptSession(assessmentGrant);
});
function openTabbedRecord() {
    const fetcher = vi.fn(async (url: string) => {
        const path = new URL(url).pathname;
        return new Response(
            JSON.stringify(
                path.endsWith('/consultations')
                    ? {
                          data: [
                              {
                                  id: 'historical',
                                  occurredAt: '2026-11-19T12:00:00.000Z',
                                  reason: 'Seguimiento de prueba'
                              }
                          ],
                          meta: { page: 1, pageSize: 5, total: 1 }
                      }
                    : path.endsWith('/menus')
                      ? {
                            data: [
                                {
                                    id: 'menu-summary',
                                    date: '2026-11-20',
                                    revision: 3
                                }
                            ],
                            meta: { page: 1, pageSize: 5, total: 1 }
                        }
                      : patient
            )
        );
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
    return fetcher;
}
it('sincroniza el selector compacto con las pestañas y conserva el borrador al navegar', async () => {
    const user = userEvent.setup();
    openTabbedRecord();
    const select = await screen.findByLabelText('Sección del expediente');
    expect((select as HTMLSelectElement).value).toBe('summary');
    expect(
        within(select)
            .getAllByRole('option')
            .map((option) => option.textContent)
    ).toEqual(['Resumen', 'Consultas', 'Menús', 'Datos del paciente']);
    await user.selectOptions(select, 'personal');
    expect(
        screen.getByRole('tabpanel', { name: 'Datos del paciente' })
    ).toBeTruthy();
    expect(
        screen
            .getByRole('tab', { name: 'Datos del paciente', hidden: true })
            .getAttribute('aria-selected')
    ).toBe('true');
    // jsdom no evalúa container queries: simular el modo ancho.
    screen.getByRole('tablist', { hidden: true }).style.display = 'flex';
    await user.click(screen.getByRole('tab', { name: 'Resumen' }));
    expect((select as HTMLSelectElement).value).toBe('summary');
    await user.click(screen.getByRole('button', { name: 'Nuevo menú diario' }));
    expect((select as HTMLSelectElement).value).toBe('menus');
    fireEvent.change(
        screen.getByLabelText('Recomendaciones del menú (opcional)'),
        { target: { value: 'Borrador móvil' } }
    );
    await user.selectOptions(select, 'consultations');
    expect(select.getAttribute('aria-controls')).toBe(
        'record-panel-consultations'
    );
    await user.selectOptions(select, 'menus');
    expect(
        (
            screen.getByLabelText(
                'Recomendaciones del menú (opcional)'
            ) as HTMLTextAreaElement
        ).value
    ).toBe('Borrador móvil');
});
it('muestra un resumen compacto y permite navegar pestañas con flechas, Home y End', async () => {
    const user = userEvent.setup();
    openTabbedRecord();
    await screen.findByRole('button', { name: 'Ver última consulta' });
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    const summary = screen.getByRole('tabpanel', { name: 'Resumen' });
    expect(within(summary).getByText('Seguimiento de prueba')).toBeTruthy();
    expect(within(summary).getByText(/Revisión 3/)).toBeTruthy();
    expect(
        screen.queryByRole('heading', { name: 'Datos personales y contacto' })
    ).toBeNull();
    expect(
        screen.queryByRole('button', { name: 'Archivar paciente' })
    ).toBeNull();
    screen.getByRole('tablist', { hidden: true }).style.display = 'flex';
    const tab = screen.getByRole('tab', { name: 'Resumen' });
    tab.focus();
    await user.keyboard('{ArrowRight}');
    expect(
        screen
            .getByRole('tab', { name: 'Consultas' })
            .getAttribute('aria-selected')
    ).toBe('true');
    expect(document.activeElement).toBe(
        screen.getByRole('tab', { name: 'Consultas' })
    );
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    await user.keyboard('{End}');
    expect(
        screen.getByRole('tabpanel', { name: 'Datos del paciente' })
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Editar paciente' })).toBeTruthy();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tabpanel', { name: 'Resumen' })).toBeTruthy();
    await user.keyboard('{ArrowLeft}');
    expect(
        screen.getByRole('tabpanel', { name: 'Datos del paciente' })
    ).toBeTruthy();
});
it('abre un menú desde la cabecera y conserva el borrador al cambiar pestañas o repetir la acción', async () => {
    const user = userEvent.setup();
    const fetcher = openTabbedRecord();
    await screen.findByRole('button', { name: 'Nuevo menú diario' });
    await user.click(screen.getByRole('button', { name: 'Nuevo menú diario' }));
    expect(screen.getByRole('tabpanel', { name: 'Menús' })).toBeTruthy();
    const field = screen.getByLabelText('Recomendaciones del menú (opcional)');
    fireEvent.change(field, { target: { value: 'Borrador sin guardar' } });
    await user.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'consultations'
    );
    expect(
        screen.queryByRole('region', { name: 'Editor de menú para guardar' })
    ).toBeNull();
    await user.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'menus'
    );
    expect(
        (
            screen.getByLabelText(
                'Recomendaciones del menú (opcional)'
            ) as HTMLTextAreaElement
        ).value
    ).toBe('Borrador sin guardar');
    await user.click(screen.getByRole('button', { name: 'Nuevo menú diario' }));
    expect(
        (
            screen.getByLabelText(
                'Recomendaciones del menú (opcional)'
            ) as HTMLTextAreaElement
        ).value
    ).toBe('Borrador sin guardar');
    expect(
        fetcher.mock.calls.every(
            ([url]) => !String(url).includes('/menus/menu-summary')
        )
    ).toBe(true);
});
afterEach(() => {
    cleanup();
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
it('abre la consulta del expediente en diálogo y restaura el foco al historial al cerrar', async () => {
    const user = userEvent.setup();
    queryClient.clear();
    const consultation = {
        ...savedConsultationFixture(),
        patientId: patient.id
    };
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) => {
            const path = new URL(url).pathname;
            const body = path.endsWith(`/consultations/${consultation.id}`)
                ? consultation
                : path.endsWith('/consultations')
                  ? {
                        data: [consultation],
                        meta: { page: 1, pageSize: 5, total: 1 }
                    }
                  : path.endsWith('/menus')
                    ? { data: [], meta: { page: 1, pageSize: 5, total: 0 } }
                    : patient;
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
    await user.selectOptions(
        await screen.findByLabelText('Sección del expediente'),
        'consultations'
    );
    const trigger = await screen.findByRole('button', { name: /Ver consulta/ });
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', {
        name: 'Detalle de consulta guardada'
    });
    expect(
        await within(dialog).findByRole('button', { name: 'Antropometría' })
    ).toBeTruthy();
    await user.click(
        within(dialog).getByRole('button', { name: 'Cerrar formulario' })
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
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
    await screen.findByRole('button', { name: 'Ver última consulta' });
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'personal'
    );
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
    expect(screen.queryByRole('link', { name: 'Editar paciente' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Nueva consulta' })).toBeNull();
    expect(
        screen.queryByRole('button', { name: 'Nuevo menú diario' })
    ).toBeNull();
    expect(requests.filter((item) => item.method !== 'GET')).toEqual([
        { path: `/api/v1/patients/${patient.id}/archive`, method: 'POST' }
    ]);
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'consultations'
    );
    expect(
        within(screen.getByRole('tabpanel', { name: 'Consultas' })).getByText(
            'Consulta histórica conservada'
        )
    ).toBeTruthy();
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
    await screen.findByRole('button', { name: 'Ver última consulta' });
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'personal'
    );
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
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'consultations'
    );
    expect(
        within(screen.getByRole('tabpanel', { name: 'Consultas' })).getByText(
            'Consulta histórica conservada'
        )
    ).toBeTruthy();
    expect(writes).toEqual([`/api/v1/patients/${patient.id}/reactivate`]);
});
