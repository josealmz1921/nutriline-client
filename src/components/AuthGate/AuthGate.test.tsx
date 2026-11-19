import {
    act,
    cleanup,
    fireEvent,
    render,
    screen
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AuthGate from './AuthGate';
import {
    acceptSession,
    clearSession,
    useSessionStore,
    type SessionGrant
} from '../../auth/sessionStore';
import { queryClient } from '../../api/queryClient';
import { apiRequest } from '../../api/client';

const grant = (): SessionGrant => ({
    sessionExpiresAt: new Date(Date.now() + 1000).toISOString(),
    accessToken: 'fictitious-token',
    tokenType: 'Bearer',
    expiresIn: 300,
    user: {
        id: 'clock-test',
        email: 'clock@example.invalid',
        role: 'NUTRITIONIST',
        status: 'ACTIVE',
        nutritionistProfile: {
            id: 'clock-profile',
            displayName: 'Cuenta ficticia',
            timezone: 'UTC'
        }
    }
});
beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv('VITE_DATA_SOURCE', 'api');
    clearSession();
    acceptSession(grant());
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});
const open = () =>
    render(
        <MemoryRouter initialEntries={['/private']}>
            <Routes>
                <Route
                    path="/private"
                    element={
                        <AuthGate>
                            <h1>Contenido privado</h1>
                        </AuthGate>
                    }
                />
                <Route
                    path="/login"
                    element={<h1>Login</h1>}
                />
            </Routes>
        </MemoryRouter>
    );
it('redirige automáticamente al vencer sin pedir ni esperar otra petición', () => {
    queryClient.setQueryData(['clinical-expiry'], 'fictitious-private-data');
    open();
    expect(screen.getByText('Contenido privado')).toBeTruthy();
    act(() => {
        vi.advanceTimersByTime(1001);
    });
    expect(screen.getByText('Login')).toBeTruthy();
    expect(queryClient.getQueryData(['clinical-expiry'])).toBeUndefined();
    expect(useSessionStore.getState().accessToken).toBeNull();
});
it('volver a una pestaña suspendida comprueba el vencimiento', () => {
    open();
    vi.setSystemTime(Date.now() + 2000);
    fireEvent(window, new Event('focus'));
    expect(screen.getByText('Login')).toBeTruthy();
});
it('la renovación no extiende el vencimiento absoluto', () => {
    const original = grant();
    acceptSession(original);
    open();
    act(() => {
        vi.advanceTimersByTime(500);
        acceptSession({ ...original, accessToken: 'rotated-token' });
    });
    act(() => {
        vi.advanceTimersByTime(501);
    });
    expect(screen.getByText('Login')).toBeTruthy();
});
it('sin sesión o con error de restauración no deja una pantalla privada bloqueada', () => {
    clearSession('error', 'Sin red al restaurar');
    open();
    expect(screen.getByText('Login')).toBeTruthy();
    expect(screen.queryByText('Contenido privado')).toBeNull();
});
it('impide escrituras tras el vencimiento aun antes del temporizador', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.setSystemTime(Date.now() + 2000);
    await expect(
        apiRequest('/patients', { method: 'POST', body: '{}' })
    ).rejects.toThrow('sesión terminó');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(useSessionStore.getState().phase).toBe('anonymous');
});
