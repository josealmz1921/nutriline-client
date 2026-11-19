import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { patientQuery, patientsKey } from '../../api/clinical';
import { consultationsKey } from '../../api/consultations';
import { appointmentsKey } from '../../api/appointments';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import * as sessionClient from '../../auth/sessionClient';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import {
    archivePatientFixture as patient,
    archivedPatientFixture as archived
} from './archiveTestFixtures';
import ApiPatientArchive from './ApiPatientArchive';

const account = assessmentGrant.user.id;
const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });
const renderArchive = (value = patient) =>
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiPatientArchive patient={value} />
            </MemoryRouter>
        </QueryClientProvider>
    );
const open = async () => {
    await userEvent.click(
        screen.getByRole('button', { name: 'Archivar paciente' })
    );
    return screen.getByRole('dialog', {
        name: 'Confirmar archivo del paciente'
    });
};
beforeEach(() => {
    queryClient.clear();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it('abrir, cancelar y Escape no envían datos; advierte del alcance del archivo', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    expect(screen.getByText(patient.fullName)).toBeTruthy();
    expect(
        screen.getByText(/Las citas existentes no se cancelarán/)
    ).toBeTruthy();
    expect(
        screen.getByText(/Podrás reactivarlo desde este expediente/)
    ).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await open();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
});
it('confirmar aplica el registro del servidor e invalida solo las listas de la cuenta', async () => {
    const keys = [
        patientsKey(account),
        consultationsKey(account),
        appointmentsKey(account),
        ['account', account, 'dashboard']
    ];
    keys.forEach((key) => queryClient.setQueryData(key, { synthetic: true }));
    queryClient.setQueryData(patientsKey('other-account'), { untouched: true });
    const historyKey = [
        ...patientQuery(account, patient.id).queryKey,
        'history',
        1
    ];
    queryClient.setQueryData(historyKey, { syntheticHistory: true });
    const fetcher = vi.fn(async () => reply(archived));
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByText(/Paciente archivado en el servidor/);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
        queryClient.getQueryData(patientQuery(account, patient.id).queryKey)
    ).toEqual(archived);
    await waitFor(() =>
        keys.forEach((key) =>
            expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
        )
    );
    expect(
        queryClient.getQueryState(patientsKey('other-account'))?.isInvalidated
    ).toBe(false);
    expect(queryClient.getQueryData(historyKey)).toEqual({
        syntheticHistory: true
    });
    expect(queryClient.getQueryState(historyKey)?.isInvalidated).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
});
it('bloquea doble confirmación y cierre mientras el envío está pendiente', async () => {
    let finish!: (value: Response) => void;
    const fetcher = vi.fn(
        () =>
            new Promise<Response>((resolve) => {
                finish = resolve;
            })
    );
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    const confirm = screen.getByRole('button', {
        name: 'Confirmar y archivar paciente'
    });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    await userEvent.click(
        screen.getByRole('button', { name: 'Cerrar formulario' })
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeTruthy();
    finish(reply(archived));
    await screen.findByText(/Paciente archivado en el servidor/);
});
it('una respuesta perdida permite solo repetir el archivo del mismo ID, nunca automáticamente', async () => {
    const fetcher = vi
        .fn()
        .mockRejectedValueOnce(new TypeError('red perdida'))
        .mockImplementation(async () => reply(archived));
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByText(/No pudimos confirmar el estado/);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Paciente archivado en el servidor/)).toBeNull();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.click(
        screen.getByRole('button', {
            name: 'Repetir archivo del mismo paciente'
        })
    );
    await screen.findByText(/Paciente archivado en el servidor/);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[0][0]).toBe(fetcher.mock.calls[1][0]);
    expect(fetcher.mock.calls.map((call) => call[1].body)).toEqual([
        '{}',
        '{}'
    ]);
});
it('comprueba una respuesta incierta por GET y no vuelve a escribir si ya está archivado', async () => {
    const fetcher = vi
        .fn()
        .mockImplementationOnce(async () => reply({}))
        .mockImplementation(async () => reply(archived));
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByRole('button', { name: 'Comprobar estado' });
    await userEvent.click(
        screen.getByRole('button', { name: 'Comprobar estado' })
    );
    await screen.findByText(/Paciente archivado en el servidor/);
    expect(fetcher.mock.calls[1][1].method ?? 'GET').toBe('GET');
    expect(String(fetcher.mock.calls[1][0])).toMatch(
        new RegExp(`/patients/${patient.id}$`)
    );
});
it('una lectura activa tras respuesta incierta no se presenta como archivo fallido definitivo', async () => {
    const fetcher = vi
        .fn()
        .mockRejectedValueOnce(new TypeError('red perdida'))
        .mockImplementation(async () => reply(patient));
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByRole('button', { name: 'Comprobar estado' });
    await userEvent.click(
        screen.getByRole('button', { name: 'Comprobar estado' })
    );
    await screen.findByText(/El envío anterior podría seguir en proceso/);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByText(/Paciente archivado en el servidor/)).toBeNull();
});
it('un rechazo 403 muestra el error, permite cerrar y no modifica el expediente', async () => {
    queryClient.setQueryData(
        patientQuery(account, patient.id).queryKey,
        patient
    );
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => reply({ error: { message: 'Acceso denegado' } }, 403))
    );
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByText('Acceso denegado');
    expect(
        queryClient.getQueryData(patientQuery(account, patient.id).queryKey)
    ).toEqual(patient);
    expect(
        (
            screen.getByRole('button', {
                name: 'Confirmar y archivar paciente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
});
it('un paciente archivado ofrece reactivar, nunca volver a archivar', () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    renderArchive(archived);
    expect(
        screen.getByRole('button', { name: 'Reactivar paciente' })
    ).toBeTruthy();
    expect(
        screen.queryByRole('button', { name: 'Archivar paciente' })
    ).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
});
it('tras un 401 renueva sesión pero pide nueva confirmación sin repetir la escritura', async () => {
    const refresh = vi
        .spyOn(sessionClient, 'refreshSession')
        .mockResolvedValue();
    const fetcher = vi
        .fn()
        .mockImplementationOnce(async () => reply({}, 401))
        .mockImplementation(async () => reply(archived));
    vi.stubGlobal('fetch', fetcher);
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByText(/Sesión renovada. Confirma de nuevo/);
    expect(refresh).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    await screen.findByText(/Paciente archivado en el servidor/);
    expect(fetcher).toHaveBeenCalledTimes(2);
});
it('una respuesta tardía no repuebla caché tras salir o cambiar de cuenta', async () => {
    let finish!: (value: Response) => void;
    vi.stubGlobal(
        'fetch',
        vi.fn(
            () =>
                new Promise<Response>((resolve) => {
                    finish = resolve;
                })
        )
    );
    renderArchive();
    await open();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y archivar paciente' })
    );
    clearSession();
    acceptSession({
        ...assessmentGrant,
        user: { ...assessmentGrant.user, id: 'other-account' }
    });
    finish(reply(archived));
    await waitFor(() =>
        expect(
            (
                screen.getByRole('button', {
                    name: 'Confirmar y archivar paciente'
                }) as HTMLButtonElement
            ).disabled
        ).toBe(false)
    );
    expect(
        queryClient.getQueryData(patientQuery(account, patient.id).queryKey)
    ).toBeUndefined();
    expect(
        queryClient.getQueryData(
            patientQuery('other-account', patient.id).queryKey
        )
    ).toBeUndefined();
});
const openReactivation = async () => {
    await userEvent.click(
        screen.getByRole('button', { name: 'Reactivar paciente' })
    );
    return screen.getByRole('dialog', {
        name: 'Confirmar reactivación del paciente'
    });
};
it('revisar o cancelar reactivación no escribe, y explica que no modifica historial ni citas', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    renderArchive(archived);
    await openReactivation();
    expect(
        screen.getByText(/No se crearán consultas ni se modificarán citas/)
    ).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
});
it('confirma reactivación y actualiza expediente y listas sin borrar el historial', async () => {
    const keys = [
        patientsKey(account),
        consultationsKey(account),
        appointmentsKey(account),
        ['account', account, 'dashboard']
    ];
    keys.forEach((key) => queryClient.setQueryData(key, { synthetic: true }));
    const historyKey = [
        ...patientQuery(account, patient.id).queryKey,
        'history',
        1
    ];
    queryClient.setQueryData(historyKey, { syntheticHistory: true });
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => reply(patient))
    );
    renderArchive(archived);
    await openReactivation();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y reactivar paciente' })
    );
    await screen.findByText(/Paciente reactivado en el servidor/);
    expect(
        queryClient.getQueryData(patientQuery(account, patient.id).queryKey)
    ).toEqual(patient);
    await waitFor(() =>
        keys.forEach((key) =>
            expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
        )
    );
    expect(queryClient.getQueryData(historyKey)).toEqual({
        syntheticHistory: true
    });
    expect(queryClient.getQueryState(historyKey)?.isInvalidated).toBe(false);
});
it('una respuesta perdida congela la versión revisada y repite exactamente la misma reactivación', async () => {
    const fetcher = vi
        .fn()
        .mockRejectedValueOnce(new TypeError('red perdida'))
        .mockImplementation(async () => reply(patient));
    vi.stubGlobal('fetch', fetcher);
    const view = renderArchive(archived);
    await openReactivation();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y reactivar paciente' })
    );
    await screen.findByRole('button', {
        name: 'Repetir la misma reactivación'
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    view.rerender(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiPatientArchive
                    patient={{
                        ...archived,
                        updatedAt: '2026-11-19T14:00:00.000Z'
                    }}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.click(
        screen.getByRole('button', { name: 'Repetir la misma reactivación' })
    );
    await screen.findByText(/Paciente reactivado en el servidor/);
    expect(fetcher.mock.calls[0][0]).toBe(fetcher.mock.calls[1][0]);
    expect(fetcher.mock.calls.map((call) => JSON.parse(call[1].body))).toEqual([
        { expectedUpdatedAt: archived.updatedAt },
        { expectedUpdatedAt: archived.updatedAt }
    ]);
});
it('permite confirmar reactivación por GET sin una segunda escritura', async () => {
    const fetcher = vi
        .fn()
        .mockImplementationOnce(async () => reply({}))
        .mockImplementation(async () => reply(patient));
    vi.stubGlobal('fetch', fetcher);
    renderArchive(archived);
    await openReactivation();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y reactivar paciente' })
    );
    await screen.findByRole('button', { name: 'Comprobar estado' });
    await userEvent.click(
        screen.getByRole('button', { name: 'Comprobar estado' })
    );
    await screen.findByText(/Paciente reactivado en el servidor/);
    expect(fetcher.mock.calls[1][1].method ?? 'GET').toBe('GET');
});
it('un conflicto 409 conserva el archivado sin reintentar y permite cerrar para actualizar', async () => {
    queryClient.setQueryData(
        patientQuery(account, patient.id).queryKey,
        archived
    );
    const fetcher = vi.fn(async () =>
        reply({ error: { message: 'La ficha cambió desde la revisión.' } }, 409)
    );
    vi.stubGlobal('fetch', fetcher);
    renderArchive(archived);
    await openReactivation();
    await userEvent.click(
        screen.getByRole('button', { name: 'Confirmar y reactivar paciente' })
    );
    await screen.findByText('La ficha cambió desde la revisión.');
    expect(
        queryClient.getQueryData(patientQuery(account, patient.id).queryKey)
    ).toEqual(archived);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(
        (
            screen.getByRole('button', {
                name: 'Confirmar y reactivar paciente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
});
