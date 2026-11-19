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
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import ApiConsultationRegistration from './ApiConsultationRegistration';
import { assessmentGrant, assessmentPatient } from './assessmentTestHelpers';
import {
    consultationToRecall,
    consultationSkipRecall,
    consultationSkipHabits,
    consultationReview
} from '../ConsultationRegistration/consultationTestHelpers';
import { selectRecallOption } from '../DietaryRecall/recallTestHelpers';

beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
    vi.stubEnv('VITE_DATA_SOURCE', 'api');
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});
function renderCapture() {
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter
                initialEntries={[`/patients/${assessmentPatient.id}/new`]}
            >
                <Routes>
                    <Route
                        path="/patients/:patientId/new"
                        element={<ApiConsultationRegistration />}
                    />
                    <Route
                        path="/dashboard/consultas/:id"
                        element={<h1>Consulta guardada</h1>}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
}
async function reviewAll() {
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Nueva consulta' });
    await consultationToRecall(user);
    await consultationSkipRecall(user);
    await consultationSkipHabits(user);
    await consultationReview(user);
    return user;
}
it('usa el paciente del servidor y no monta captura para archivados', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({
                        ...assessmentPatient,
                        archivedAt: '2026-11-01T00:00:00Z'
                    })
                )
            )
    );
    renderCapture();
    expect(
        await screen.findByRole('heading', { name: 'Paciente archivado' })
    ).toBeTruthy();
    expect(screen.queryByLabelText('Motivo de consulta')).toBeNull();
});
it('la revisión no guarda; solo la confirmación envía los seis pasos y no un menú', async () => {
    const fetchMock = vi.fn(async (_url: unknown, init?: RequestInit) =>
        init?.method === 'POST'
            ? new Response(
                  JSON.stringify({
                      id: 'saved-consultation',
                      patientId: assessmentPatient.id
                  }),
                  { status: 201 }
              )
            : new Response(JSON.stringify(assessmentPatient))
    );
    vi.stubGlobal('fetch', fetchMock);
    renderCapture();
    const user = await reviewAll();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('heading', { name: 'Menú diario' })).toBeNull();
    await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
            name: 'Guardar consulta'
        })
    );
    await screen.findByRole('heading', { name: 'Consulta guardada' });
    const [, init] = fetchMock.mock.calls.find(
        ([, options]) => options?.method === 'POST'
    )!;
    const input = JSON.parse(String(init!.body));
    expect(input.assessment.schemaVersion).toBe(1);
    expect(Object.keys(input.assessment.captures).sort()).toEqual([
        'anthropometry',
        'biochemistry',
        'formulas',
        'habits',
        'recall'
    ]);
    expect(input.patientUpdatedAt).toBe(assessmentPatient.updatedAt);
    expect(input).not.toHaveProperty('menu');
});
it('ediciones previas revocan confirmaciones posteriores antes de permitir guardar', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(new Response(JSON.stringify(assessmentPatient)))
    );
    renderCapture();
    const user = await reviewAll();
    await user.click(
        screen.getByRole('button', { name: 'Volver al formulario' })
    );
    await user.click(
        within(
            screen.getByRole('navigation', { name: 'Secciones de la consulta' })
        ).getByRole('button', { name: /Antropometría/ })
    );
    await selectRecallOption(
        user,
        'Disponibilidad de mediciones',
        'Mediciones no realizadas'
    );
    expect(
        (
            screen.getByRole('progressbar', {
                name: 'Secciones completadas'
            }) as HTMLProgressElement
        ).value
    ).toBe(1);
    expect(
        screen.queryByRole('button', { name: 'Guardar consulta' })
    ).toBeNull();
});
it('una respuesta perdida permite repetir exactamente el mismo payload sin otra captura', async () => {
    const writes: string[] = [];
    const fetchMock = vi.fn(async (_url: unknown, init?: RequestInit) => {
        if (init?.method !== 'POST')
            return new Response(JSON.stringify(assessmentPatient));
        writes.push(String(init.body));
        if (writes.length === 1)
            throw new TypeError('Respuesta perdida ficticia');
        return new Response(
            JSON.stringify({
                id: 'same-consultation',
                patientId: assessmentPatient.id
            }),
            { status: 201 }
        );
    });
    vi.stubGlobal('fetch', fetchMock);
    renderCapture();
    const user = await reviewAll();
    await user.click(screen.getByRole('button', { name: 'Guardar consulta' }));
    const retry = await screen.findByRole('button', {
        name: 'Reintentar el mismo guardado'
    });
    expect(
        (
            screen.getByRole('button', {
                name: 'Volver al formulario'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(screen.getByText(/El servidor pudo haber guardado/)).toBeTruthy();
    await user.click(retry);
    await screen.findByRole('heading', { name: 'Consulta guardada' });
    expect(writes).toHaveLength(2);
    expect(writes[0]).toBe(writes[1]);
});
it('conserva todas las secciones capturadas con ejemplos sin guardar automáticamente', async () => {
    const fetchMock = vi.fn(async (_url: unknown, init?: RequestInit) =>
        init?.method === 'POST'
            ? new Response(
                  JSON.stringify({
                      id: 'full-consultation',
                      patientId: assessmentPatient.id
                  }),
                  { status: 201 }
              )
            : new Response(JSON.stringify(assessmentPatient))
    );
    vi.stubGlobal('fetch', fetchMock);
    renderCapture();
    await screen.findByRole('heading', { name: 'Nueva consulta' });
    const user = userEvent.setup();
    for (const action of [
        'Continuar',
        'Continuar',
        'Completar sección',
        'Completar R24',
        'Continuar',
        'Revisar consulta'
    ]) {
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        await user.click(screen.getByRole('button', { name: action }));
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Guardar consulta' }));
    await screen.findByRole('heading', { name: 'Consulta guardada' });
    const input = JSON.parse(String(fetchMock.mock.calls[1][1]!.body));
    expect(input.assessment.captures.biochemistry.results.glucose.value).toBe(
        '92'
    );
    expect(Object.keys(input.assessment.captures.recall.meals)).toHaveLength(5);
    expect(input.assessment.captures.habits.activities).toHaveLength(1);
    expect(input.assessment.captures.formulas.metabolicAuthor).toBe('mifflin');
    expect(
        input.assessment.results.find(
            (row: { group: string; id: string }) =>
                row.group === 'formulas' && row.id === 'bmr'
        ).value
    ).toBeGreaterThan(0);
    expect(input.assessment.clinicalApproval).toBe(false);
}, 20000);
it('un 400 conserva todos los datos y un error de lectura nunca muestra fixtures', async () => {
    const fetchMock = vi.fn(async (_url: unknown, init?: RequestInit) =>
        init?.method === 'POST'
            ? new Response(
                  JSON.stringify({
                      error: {
                          message: 'Captura rechazada',
                          requestId: 'test-ref'
                      }
                  }),
                  { status: 400 }
              )
            : new Response(JSON.stringify(assessmentPatient))
    );
    vi.stubGlobal('fetch', fetchMock);
    renderCapture();
    const user = await reviewAll();
    await user.click(screen.getByRole('button', { name: 'Guardar consulta' }));
    expect(
        await screen.findByText('Captura rechazada Referencia: test-ref')
    ).toBeTruthy();
    await user.click(
        screen.getByRole('button', { name: 'Volver al formulario' })
    );
    expect((screen.getByLabelText('Peso (kg)') as HTMLInputElement).value).toBe(
        '64.2'
    );
    expect(
        (screen.getByLabelText('Motivo de consulta') as HTMLTextAreaElement)
            .value
    ).toBe('Consulta ficticia');
    expect(screen.queryByText('Mariana Solís Peña')).toBeNull();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
});
