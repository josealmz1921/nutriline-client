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
import {
    acceptSession,
    clearSession,
    type SessionGrant
} from '../../auth/sessionStore';
import { queryClient } from '../../api/queryClient';
import { patientQuery, patientsKey, type ApiPatient } from '../../api/clinical';
import ApiPatientForm from './ApiPatientForm';
import ApiPatientEditing from '../ApiPatientEditing';

const grant: SessionGrant = {
    sessionExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    accessToken: 'fictitious',
    tokenType: 'Bearer',
    expiresIn: 300,
    user: {
        id: 'form-account',
        email: 'test@nutriline.example',
        role: 'NUTRITIONIST',
        status: 'ACTIVE',
        nutritionistProfile: {
            id: 'test-profile',
            displayName: 'Prueba ficticia',
            timezone: 'America/Mexico_City'
        }
    }
};
const patient: ApiPatient = {
    id: 'test-patient',
    fullName: 'Paciente ficticio',
    birthDate: '1990-01-01',
    email: 'test@example.invalid',
    phone: null,
    occupation: null,
    gender: 'Mujer',
    nationality: 'MX',
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
};
function renderForm(edit = false) {
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[edit ? '/edit' : '/new']}>
                <Routes>
                    <Route
                        path="/new"
                        element={<ApiPatientForm />}
                    />
                    <Route
                        path="/edit"
                        element={<ApiPatientForm patient={patient} />}
                    />
                    <Route
                        path="/dashboard/pacientes/:patientId"
                        element={<h1>Expediente guardado</h1>}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
}
beforeEach(() => {
    clearSession();
    acceptSession(grant);
    vi.stubEnv('VITE_DATA_SOURCE', 'api');
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});
async function fillRequired() {
    const user = userEvent.setup();
    await user.type(
        screen.getByLabelText(/^Nombre completo/),
        'Paciente ficticio'
    );
    await user.type(
        screen.getByLabelText(/^Fecha de nacimiento/),
        '1990-01-01'
    );
    return user;
}
it('valida antes de revisar o enviar', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderForm();
    await userEvent.click(
        screen.getByRole('button', { name: 'Revisar datos' })
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('Ingresa el nombre completo.')).toBeTruthy();
});
it('revisar y volver conserva la captura sin hacer peticiones', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderForm();
    const user = await fillRequired();
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.click(
        screen.getByRole('button', { name: 'Volver al formulario' })
    );
    expect(
        (screen.getByLabelText(/^Nombre completo/) as HTMLInputElement).value
    ).toBe('Paciente ficticio');
    expect(fetchMock).not.toHaveBeenCalled();
});
it('crea solo la identidad tras confirmación explícita y actualiza la caché por cuenta', async () => {
    const saved = { ...patient, email: null, gender: null, nationality: null };
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(JSON.stringify(saved), { status: 201 })
        );
    vi.stubGlobal('fetch', fetchMock);
    queryClient.setQueryData([...patientsKey(grant.user.id), 'test-page'], {
        data: []
    });
    renderForm();
    const user = await fillRequired();
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    await screen.findByRole('heading', { name: 'Expediente guardado' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3001/api/v1/patients');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
        fullName: 'Paciente ficticio',
        birthDate: '1990-01-01',
        email: null,
        phone: null,
        occupation: null,
        gender: null,
        nationality: null
    });
    expect(
        queryClient.getQueryData(
            patientQuery(grant.user.id, patient.id).queryKey
        )
    ).toEqual(saved);
    expect(
        queryClient.getQueryState([...patientsKey(grant.user.id), 'test-page'])
            ?.isInvalidated
    ).toBe(true);
});
it('edita solo lo cambiado y permite limpiar valores con null', async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(JSON.stringify({ ...patient, email: null }))
        );
    vi.stubGlobal('fetch', fetchMock);
    renderForm(true);
    await userEvent.clear(screen.getByLabelText(/^Correo electrónico/));
    await userEvent.click(
        screen.getByRole('button', { name: 'Revisar cambios' })
    );
    await userEvent.click(
        screen.getByRole('button', { name: 'Guardar paciente' })
    );
    await screen.findByRole('heading', { name: 'Expediente guardado' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain(`/patients/${patient.id}`);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({
        email: null,
        expectedUpdatedAt: patient.updatedAt
    });
});
it('no envía un PATCH sin cambios', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderForm(true);
    await userEvent.click(
        screen.getByRole('button', { name: 'Revisar cambios' })
    );
    expect(screen.getByText('No hay cambios para guardar.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
});
it('conserva borrador y permite corregir un error 400 sin fallback', async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(
                JSON.stringify({
                    error: {
                        message: 'Correo rechazado',
                        requestId: 'req-form'
                    }
                }),
                { status: 400 }
            )
        );
    vi.stubGlobal('fetch', fetchMock);
    renderForm();
    const user = await fillRequired();
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    expect(
        await screen.findByText('Correo rechazado Referencia: req-form')
    ).toBeTruthy();
    await user.click(
        screen.getByRole('button', { name: 'Volver al formulario' })
    );
    expect(
        (screen.getByLabelText(/^Nombre completo/) as HTMLInputElement).value
    ).toBe(patient.fullName);
    expect(fetchMock).toHaveBeenCalledTimes(1);
});
it('bloquea reenvíos tras una respuesta incierta para no duplicar altas', async () => {
    const fetchMock = vi
        .fn()
        .mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    renderForm();
    const user = await fillRequired();
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    expect(
        await screen.findByText(/No pudimos confirmar si el servidor guardó/)
    ).toBeTruthy();
    expect(
        (
            screen.getByRole('button', {
                name: 'Guardar paciente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
});
it('409 mantiene los cambios y no sobrescribe la versión de otra pestaña', async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(
                JSON.stringify({ error: { message: 'El paciente cambió' } }),
                { status: 409 }
            )
        );
    vi.stubGlobal('fetch', fetchMock);
    renderForm(true);
    await userEvent.clear(screen.getByLabelText(/^Correo electrónico/));
    await userEvent.click(
        screen.getByRole('button', { name: 'Revisar cambios' })
    );
    await userEvent.click(
        screen.getByRole('button', { name: 'Guardar paciente' })
    );
    expect(await screen.findByText('El paciente cambió')).toBeTruthy();
    expect(
        (
            screen.getByRole('button', {
                name: 'Guardar paciente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(
        screen
            .getByRole('link', { name: 'Comprobar expediente en otra pestaña' })
            .getAttribute('target')
    ).toBe('_blank');
});
it('un 401 renueva la sesión sin repetir la escritura y conserva la revisión', async () => {
    const previous = Object.getOwnPropertyDescriptor(navigator, 'locks');
    Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: {
            request: (_name: string, callback: () => Promise<void>) =>
                callback()
        }
    });
    try {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({ error: { message: 'Token caducado' } }),
                    { status: 401 }
                )
            )
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        ...grant,
                        accessToken: 'renewed-fictitious'
                    })
                )
            )
            .mockResolvedValueOnce(
                new Response(JSON.stringify(patient), { status: 201 })
            );
        vi.stubGlobal('fetch', fetchMock);
        renderForm();
        const user = await fillRequired();
        await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
        await user.click(
            screen.getByRole('button', { name: 'Guardar paciente' })
        );
        expect(
            await screen.findByText(/Sesión renovada. Tus datos siguen aquí/)
        ).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(screen.getByRole('dialog')).toBeTruthy();
        await user.click(
            screen.getByRole('button', { name: 'Guardar paciente' })
        );
        await screen.findByRole('heading', { name: 'Expediente guardado' });
        expect(fetchMock).toHaveBeenCalledTimes(3);
    } finally {
        if (previous) Object.defineProperty(navigator, 'locks', previous);
        else Reflect.deleteProperty(navigator, 'locks');
    }
});
it('un dato actualizado en background no pisa un borrador de edición abierto', async () => {
    const view = render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiPatientForm patient={patient} />
            </MemoryRouter>
        </QueryClientProvider>
    );
    await userEvent.clear(screen.getByLabelText(/^Nombre completo/));
    await userEvent.type(
        screen.getByLabelText(/^Nombre completo/),
        'Mi borrador ficticio'
    );
    view.rerender(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiPatientForm
                    patient={{
                        ...patient,
                        fullName: 'Cambio externo',
                        updatedAt: '2026-11-13T09:00:00Z'
                    }}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    expect(
        (screen.getByLabelText(/^Nombre completo/) as HTMLInputElement).value
    ).toBe('Mi borrador ficticio');
});
it('deshabilita el envío mientras está pendiente y evita doble clic', async () => {
    let resolve!: (response: Response) => void;
    const fetchMock = vi.fn(
        () =>
            new Promise<Response>((done) => {
                resolve = done;
            })
    );
    vi.stubGlobal('fetch', fetchMock);
    renderForm();
    const user = await fillRequired();
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    await user.dblClick(
        screen.getByRole('button', { name: 'Guardar paciente' })
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(
        screen
            .getByRole('button', { name: 'Guardando paciente…' })
            .getAttribute('aria-busy')
    ).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Cerrar formulario' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    resolve(new Response(JSON.stringify(patient), { status: 201 }));
    await screen.findByRole('heading', { name: 'Expediente guardado' });
});
it('la edición archivada no monta campos ni permite guardar', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({
                        ...patient,
                        archivedAt: '2026-11-01T00:00:00Z'
                    })
                )
            )
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={['/patients/test-patient']}>
                <Routes>
                    <Route
                        path="/patients/:patientId"
                        element={<ApiPatientEditing />}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
    expect(
        await screen.findByRole('heading', { name: 'Paciente archivado' })
    ).toBeTruthy();
    expect(screen.queryByLabelText(/^Nombre completo/)).toBeNull();
});
it('conserva género y nacionalidad seleccionados al revisar', async () => {
    renderForm();
    const user = await fillRequired();
    await user.click(
        screen.getByRole('combobox', {
            name: 'Género (como en el registro original)'
        })
    );
    await user.click(screen.getByRole('option', { name: 'Mujer' }));
    await user.click(screen.getByRole('combobox', { name: 'Nacionalidad' }));
    await user.click(screen.getByRole('option', { name: 'México' }));
    await user.click(screen.getByRole('button', { name: 'Revisar datos' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Mujer')).toBeTruthy();
    expect(dialog.getByText('México')).toBeTruthy();
});
