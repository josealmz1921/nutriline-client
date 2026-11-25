import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Application from './Application';
import {
    acceptSession,
    clearSession,
    type SessionGrant
} from '../../auth/sessionStore';

const grant: SessionGrant = {
    sessionExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    accessToken: 'fictitious',
    tokenType: 'Bearer',
    expiresIn: 300,
    user: {
        id: 'account-test',
        email: 'test@nutriline.example',
        role: 'NUTRITIONIST',
        status: 'ACTIVE',
        nutritionistProfile: {
            id: 'profile-test',
            displayName: 'Cuenta ficticia',
            timezone: 'America/Mexico_City'
        }
    }
};
const patient = {
    id: 'patient-test',
    fullName: 'Paciente API ficticio',
    birthDate: '1990-02-03',
    email: null,
    phone: null,
    occupation: null,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
};
const route = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Application />
        </MemoryRouter>
    );
beforeEach(() => {
    vi.stubEnv('VITE_DATA_SOURCE', 'api');
    clearSession();
    acceptSession(grant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

it('protege el directorio sin sesión y no permite acceso demo', async () => {
    clearSession();
    route('/dashboard/pacientes');
    expect(
        await screen.findByRole('heading', { name: 'Qué gusto verte de nuevo' })
    ).toBeTruthy();
    expect(screen.queryByText(/Explorar pacientes de demostración/)).toBeNull();
});
it('no concede acceso clínico al administrador', async () => {
    acceptSession({
        ...grant,
        user: { ...grant.user, role: 'ADMIN', nutritionistProfile: null }
    });
    route('/dashboard/pacientes');
    expect(
        await screen.findByRole('heading', { name: 'Sin acceso clínico' })
    ).toBeTruthy();
});
it('no concede acceso administrativo al nutriólogo ni consulta datos administrativos', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    route('/admin');
    expect(await screen.findByText('Sin acceso administrativo')).toBeTruthy();
    expect(fetcher).not.toHaveBeenCalled();
});
it('abre administración para ADMIN sin solicitar expedientes clínicos', async () => {
    acceptSession({
        ...grant,
        user: { ...grant.user, role: 'ADMIN', nutritionistProfile: null }
    });
    const fetcher = vi.fn(async (url: string) => {
        expect(url).toContain('/api/v1/admin/');
        return new Response(
            JSON.stringify({
                nutritionists: 0,
                users: 0,
                blockedUsers: 0,
                activeTickets: 0
            })
        );
    });
    vi.stubGlobal('fetch', fetcher);
    route('/admin');
    expect(
        await screen.findByText('Control de cuentas y soporte')
    ).toBeTruthy();
    expect(await screen.findByText('Cuentas bloqueadas')).toBeTruthy();
    expect(fetcher.mock.calls.length).toBeGreaterThan(0);
    expect(
        fetcher.mock.calls.every(([url]) =>
            String(url).includes('/api/v1/admin/')
        )
    ).toBe(true);
});
it('conecta agenda sin mostrar datos de demostración ante errores API', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
            new Response(
                JSON.stringify({
                    error: { message: 'Agenda no disponible' }
                }),
                { status: 403 }
            )
        )
    );
    route('/dashboard/agenda');
    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeTruthy();
    expect(
        await screen.findByRole('heading', {
            name: 'No pudimos cargar la agenda completa'
        })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nueva cita' })).toBeTruthy();
});
it('conecta el directorio global de consultas a la API, sin aviso pendiente ni fixtures', async () => {
    const fetcher = vi.fn(
        async () =>
            new Response(
                JSON.stringify({
                    data: [],
                    meta: { page: 1, pageSize: 5, total: 0 },
                    summary: { patients: 0, archivedConsultations: 0 }
                })
            )
    );
    vi.stubGlobal('fetch', fetcher);
    route('/dashboard/consultas');
    expect(
        await screen.findByText('Aún no hay consultas guardadas.')
    ).toBeTruthy();
    expect(
        screen.queryByRole('heading', {
            name: 'Función pendiente de integración'
        })
    ).toBeNull();
    const [url] = fetcher.mock.calls[0] as unknown as [string];
    expect(url).toContain('/api/v1/consultations?');
});
it('muestra pacientes del servidor, conserva ausencias y abre historial', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        const body =
            url.includes('/consultations') || url.includes('/menus')
                ? { data: [], meta: { page: 1, pageSize: 5, total: 0 } }
                : url.includes('/patients?')
                  ? {
                        data: [patient],
                        meta: { page: 1, pageSize: 5, total: 1 }
                    }
                  : patient;
        return new Response(JSON.stringify(body));
    });
    vi.stubGlobal('fetch', fetchMock);
    route('/dashboard/pacientes');
    expect(await screen.findByText('Paciente API ficticio')).toBeTruthy();
    expect(screen.getByText('No disponible en el listado')).toBeTruthy();
    expect(screen.queryByText('Sin consultas')).toBeNull();
    await userEvent.click(
        screen.getByRole('link', {
            name: 'Ver expediente de Paciente API ficticio'
        })
    );
    expect(
        await screen.findByRole('heading', { name: 'Paciente API ficticio' })
    ).toBeTruthy();
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'consultations'
    );
    expect(
        await screen.findByText('No hay consultas registradas en esta página.')
    ).toBeTruthy();
    await userEvent.selectOptions(
        screen.getByLabelText('Sección del expediente'),
        'personal'
    );
    const personal = within(
        screen.getByRole('tabpanel', { name: 'Datos del paciente' })
    );
    expect(personal.getAllByText('Sin especificar')).toHaveLength(2);
    expect(personal.getAllByText('No registrado')).toHaveLength(2);
    expect(personal.getByText('No registrada')).toBeTruthy();
    expect(
        fetchMock.mock.calls.every(([url]) =>
            String(url).includes('localhost:3001/api/v1/patients')
        )
    ).toBe(true);
});
it('expone errores reales sin mostrar fixtures', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
            new Response(
                JSON.stringify({
                    error: {
                        message: 'Error ficticio de prueba',
                        requestId: 'req-test'
                    }
                }),
                { status: 403 }
            )
        )
    );
    route('/dashboard/pacientes');
    expect(
        await screen.findByRole('heading', {
            name: 'No pudimos cargar los pacientes'
        })
    ).toBeTruthy();
    expect(
        screen.getByText('Error ficticio de prueba Referencia: req-test')
    ).toBeTruthy();
    expect(screen.queryByText('Mariana Solís Peña')).toBeNull();
});
