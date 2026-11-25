import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import AdminWorkspace from './AdminWorkspace';
import AdminOverview from '../AdminOverview';
import AdminUsers from '../AdminUsers';
import AdminUserDetail from '../AdminUserDetail';
import AdminAudit from '../AdminAudit';
import SupportDesk from '../SupportDesk';
import { confirmRemoval } from '../Dialog/confirmRemoval';

vi.mock('../Dialog/confirmRemoval', () => ({ confirmRemoval: vi.fn() }));
const account = {
    id: '10000000-0000-4000-8000-000000000001',
    email: 'nutri@example.invalid',
    role: 'NUTRITIONIST',
    status: 'ACTIVE',
    createdAt: '2026-11-25T12:00:00Z',
    nutritionistProfile: {
        id: 'profile-test',
        displayName: 'Profesional prueba'
    }
};
beforeEach(() => {
    queryClient.clear();
    vi.mocked(confirmRemoval).mockResolvedValue(true);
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
function open(path = '/admin') {
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route
                        path="/admin"
                        element={<AdminWorkspace />}
                    >
                        <Route
                            index
                            element={<AdminOverview />}
                        />
                        <Route
                            path="usuarios"
                            element={<AdminUsers />}
                        />
                        <Route
                            path="usuarios/:id"
                            element={<AdminUserDetail />}
                        />
                        <Route
                            path="bitacora"
                            element={<AdminAudit />}
                        />
                        <Route
                            path="soporte"
                            element={<SupportDesk admin />}
                        />
                    </Route>
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
}
it('navega por rutas de usuarios y bitácora sin consultar ni mostrar pagos', async () => {
    const user = userEvent.setup();
    const requests: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) => {
            requests.push(url);
            const path = new URL(url).pathname;
            const data = path.endsWith('/summary')
                ? {
                      users: 1,
                      blockedUsers: 0,
                      nutritionists: 1,
                      activeTickets: 3
                  }
                : path.endsWith('/users')
                  ? { data: [account], meta: { total: 1 } }
                  : path.endsWith('/audit')
                    ? {
                          data: [
                              {
                                  id: 'event',
                                  actorEmail: 'admin@example.invalid',
                                  userId: account.id,
                                  userEmail: account.email,
                                  action: 'BLOCKED',
                                  reason: 'Motivo de prueba',
                                  createdAt: account.createdAt
                              }
                          ],
                          meta: { total: 1 }
                      }
                    : path.includes('/users/')
                      ? account
                      : {
                            data: [],
                            meta: {
                                total: 0,
                                activeCount: 3,
                                activeLimit: null
                            }
                        };
            return new Response(JSON.stringify(data));
        })
    );
    open();
    expect(await screen.findByText('Cuentas bloqueadas')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Pagos' })).toBeNull();
    await user.click(screen.getByRole('link', { name: 'Usuarios' }));
    await user.click(
        await screen.findByRole('link', {
            name: `Ver cuenta de ${account.email}`
        })
    );
    expect(
        await screen.findByLabelText('Motivo del cambio de acceso')
    ).toBeTruthy();
    await user.click(
        screen.getByRole('link', { name: 'Ver bitácora de este usuario' })
    );
    expect(await screen.findByText('Motivo: Motivo de prueba')).toBeTruthy();
    expect(
        requests.some(
            (url) =>
                url.includes(`/admin/audit?`) &&
                url.includes(`userId=${account.id}`)
        )
    ).toBe(true);
    expect(requests.some((url) => /payments|subscription/.test(url))).toBe(
        false
    );
});
it('exige motivo y confirmación, permite cancelar y luego bloquea con estado esperado', async () => {
    const user = userEvent.setup();
    const writes: unknown[] = [];
    let current = { ...account };
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: RequestInit = {}) => {
            if (init.method === 'PATCH') {
                writes.push(JSON.parse(String(init.body)));
                current = { ...current, status: 'INACTIVE' };
                return new Response(JSON.stringify(current));
            }
            return new Response(
                JSON.stringify(
                    new URL(url).pathname.includes('/users/')
                        ? current
                        : { data: [], meta: { total: 0, activeCount: 0 } }
                )
            );
        })
    );
    open(`/admin/usuarios/${account.id}`);
    await user.click(
        await screen.findByRole('button', { name: 'Bloquear cuenta' })
    );
    expect(await screen.findByText(/Explica el motivo/)).toBeTruthy();
    expect(writes).toHaveLength(0);
    await user.type(
        screen.getByLabelText('Motivo del cambio de acceso'),
        'Incumplimiento de prueba'
    );
    vi.mocked(confirmRemoval).mockResolvedValueOnce(false);
    await user.click(screen.getByRole('button', { name: 'Bloquear cuenta' }));
    expect(writes).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Bloquear cuenta' }));
    expect(await screen.findByText('Cuenta bloqueada')).toBeTruthy();
    expect(writes).toEqual([
        {
            expectedStatus: 'ACTIVE',
            status: 'INACTIVE',
            reason: 'Incumplimiento de prueba'
        }
    ]);
    expect(
        screen.getByRole('button', { name: 'Desbloquear cuenta' })
    ).toBeTruthy();
});
it('abre bitácora directamente por URL y no interpreta errores como historial vacío', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(
                    JSON.stringify({ error: { message: 'Sin acceso' } }),
                    { status: 403 }
                )
        )
    );
    open('/admin/bitacora?action=BLOCKED');
    expect(
        await screen.findByText('No pudimos cargar la bitácora')
    ).toBeTruthy();
    expect(screen.queryByText('No hay eventos con estos filtros.')).toBeNull();
});
