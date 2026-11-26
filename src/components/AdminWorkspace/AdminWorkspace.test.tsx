import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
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
    await user.click(
        within(
            screen.getByRole('navigation', {
                name: 'Navegación administrativa'
            })
        ).getByRole('link', { name: 'Usuarios' })
    );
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

function showMobileNavigation() {
    const navigation = screen.getByLabelText('Navegación móvil administrativa');
    navigation.style.display = 'grid';
    screen
        .getByRole('navigation', { name: 'Navegación administrativa' })
        .closest('aside')!.style.display = 'none';
    return navigation;
}

it('ordena la navegación móvil, marca la sección activa y mantiene el logo como inicio', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async (url: string) =>
                new Response(
                    JSON.stringify(
                        new URL(url).pathname.endsWith('/users')
                            ? { data: [], meta: { total: 0 } }
                            : {
                                  users: 0,
                                  blockedUsers: 0,
                                  nutritionists: 0,
                                  activeTickets: 0
                              }
                    )
                )
        )
    );
    open('/admin/usuarios');
    const navigation = showMobileNavigation();
    expect(
        Array.from(navigation.children).map(
            (element) =>
                element.getAttribute('aria-label') || element.textContent
        )
    ).toEqual([
        'Usuarios',
        'Soporte',
        'Inicio',
        'Bitácora',
        'Abrir menú de administración'
    ]);
    expect(
        within(navigation)
            .getByRole('link', { name: 'Usuarios' })
            .getAttribute('aria-current')
    ).toBe('page');
    expect(
        within(navigation)
            .getByRole('link', { name: 'Inicio' })
            .getAttribute('aria-current')
    ).toBeNull();
    await user.click(within(navigation).getByRole('link', { name: 'Inicio' }));
    expect(
        await screen.findByRole('heading', {
            name: 'Control de cuentas y soporte'
        })
    ).toBeTruthy();
    expect(
        within(navigation)
            .getByRole('link', { name: 'Inicio' })
            .getAttribute('aria-current')
    ).toBe('page');
});

it('el drawer bloquea scroll, cierra con Escape, restaura foco y navega desde el menú', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(JSON.stringify({ data: [], meta: { total: 0 } }))
        )
    );
    open('/admin/usuarios');
    const navigation = showMobileNavigation();
    const trigger = within(navigation).getByRole('button', {
        name: 'Abrir menú de administración'
    });
    const previousOverflow = document.body.style.overflow;
    await user.click(trigger);
    expect(
        screen
            .getByRole('dialog', { name: 'Menú de administración' })
            .getAttribute('aria-modal')
    ).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe(previousOverflow);
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', {
        name: 'Menú de administración'
    });
    expect(
        within(dialog).getByRole('link', { name: 'Cambiar contraseña' })
    ).toBeTruthy();
    expect(
        within(dialog).getByRole('button', { name: 'Cerrar sesión' })
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('link', { name: 'Bitácora' }));
    expect(
        await screen.findByRole('heading', { name: 'Bitácora administrativa' })
    ).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
        within(navigation)
            .getByRole('link', { name: 'Bitácora' })
            .getAttribute('aria-current')
    ).toBe('page');
});

it('cierra el drawer con la X, al hacer clic fuera y al volver a escritorio', async () => {
    let resize!: () => void;
    const media = {
        matches: false,
        addEventListener: vi.fn((_event: string, callback: () => void) => {
            resize = callback;
        }),
        removeEventListener: vi.fn()
    };
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => media)
    );
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(JSON.stringify({ data: [], meta: { total: 0 } }))
        )
    );
    const user = userEvent.setup();
    open('/admin/usuarios');
    const navigation = showMobileNavigation();
    const trigger = within(navigation).getByRole('button', {
        name: 'Abrir menú de administración'
    });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(trigger);
    act(() => {
        media.matches = true;
        resize();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
});

it('saltar al contenido enfoca main sin modificar la ruta ni los filtros', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(JSON.stringify({ data: [], meta: { total: 0 } }))
        )
    );
    const user = userEvent.setup();
    open('/admin/bitacora?action=BLOCKED');
    await user.click(screen.getByRole('link', { name: 'Saltar al contenido' }));
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(
        await screen.findByText('No hay eventos con estos filtros.')
    ).toBeTruthy();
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
