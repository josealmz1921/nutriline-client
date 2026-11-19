import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../api/transport';
import { apiRequest } from '../api/client';
import { queryClient } from '../api/queryClient';
import { ApiError } from '../api/errors';
import {
    acceptSession,
    clearSession,
    useSessionStore,
    type SessionGrant
} from './sessionStore';
import { loginSession, logoutSession, refreshSession } from './sessionClient';

vi.mock('../api/transport', () => ({ request: vi.fn() }));
const mocked = vi.mocked(request);
const grant: SessionGrant = {
    sessionExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    accessToken: 'test-token',
    tokenType: 'Bearer',
    expiresIn: 300,
    user: {
        id: 'account-a',
        email: 'test@nutriline.example',
        role: 'NUTRITIONIST',
        status: 'ACTIVE',
        nutritionistProfile: {
            id: 'profile-a',
            displayName: 'Cuenta ficticia',
            timezone: 'America/Mexico_City'
        }
    }
};
beforeEach(() => {
    mocked.mockReset();
    clearSession();
    Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: { request: vi.fn((_name, callback) => callback()) }
    });
});
afterEach(() => {
    clearSession();
    vi.restoreAllMocks();
});
describe('Sesión y lecturas protegidas', () => {
    it('rechaza respuestas sin vencimiento absoluto o ya vencidas', async () => {
        mocked.mockResolvedValueOnce({ ...grant, sessionExpiresAt: undefined });
        await expect(
            loginSession('test@nutriline.example', 'fictitious')
        ).rejects.toThrow('sesión terminó');
        expect(useSessionStore.getState().accessToken).toBeNull();
        mocked.mockResolvedValueOnce({
            ...grant,
            sessionExpiresAt: new Date(Date.now() - 1000).toISOString()
        });
        await expect(refreshSession()).rejects.toThrow('sesión terminó');
        expect(useSessionStore.getState().phase).toBe('anonymous');
    });
    it('no recorta la contraseña y mantiene la sesión solo en memoria', async () => {
        mocked.mockResolvedValue(grant);
        await loginSession('test@nutriline.example', ' clave ficticia ');
        expect(mocked).toHaveBeenCalledWith(
            '/auth/login',
            expect.objectContaining({
                body: JSON.stringify({
                    email: 'test@nutriline.example',
                    password: ' clave ficticia '
                })
            })
        );
        expect(useSessionStore.getState().accessToken).toBe('test-token');
        expect(localStorage.length).toBe(0);
        expect(sessionStorage.length).toBe(0);
    });
    it('coordina renovaciones concurrentes con una sola petición', async () => {
        mocked.mockResolvedValue(grant);
        const first = refreshSession();
        const second = refreshSession();
        expect(first).toBe(second);
        await Promise.all([first, second]);
        expect(mocked).toHaveBeenCalledTimes(1);
    });
    it('no reintenta una renovación con respuesta incierta', async () => {
        mocked.mockRejectedValue(new ApiError(0, 'Respuesta perdida'));
        await expect(refreshSession()).rejects.toThrow('Respuesta perdida');
        expect(mocked).toHaveBeenCalledTimes(1);
        expect(useSessionStore.getState()).toMatchObject({
            phase: 'anonymous',
            accessToken: null
        });
    });
    it('una cookie caducada conduce al login', async () => {
        mocked.mockRejectedValue(new ApiError(401, 'Caducada'));
        await expect(refreshSession()).rejects.toThrow();
        expect(useSessionStore.getState().phase).toBe('anonymous');
    });
    it('rechaza refresh sin coordinación segura entre pestañas', async () => {
        Object.defineProperty(navigator, 'locks', {
            configurable: true,
            value: undefined
        });
        await expect(refreshSession()).rejects.toThrow('coordinar');
        expect(mocked).not.toHaveBeenCalled();
    });
    it('limpia la caché al salir y no anuncia éxito si falla el servidor', async () => {
        acceptSession(grant);
        queryClient.setQueryData(['private'], 'clinical');
        mocked.mockRejectedValue(new ApiError(0, 'Sin red'));
        await expect(logoutSession()).rejects.toThrow();
        expect(queryClient.getQueryData(['private'])).toBeUndefined();
        expect(useSessionStore.getState()).toMatchObject({
            accessToken: null,
            phase: 'anonymous'
        });
    });
    it('no resucita la sesión si termina un refresh después de salir', async () => {
        let resolve!: (value: SessionGrant) => void;
        mocked.mockImplementationOnce(
            () =>
                new Promise<SessionGrant>((done) => {
                    resolve = done;
                })
        );
        const pending = refreshSession();
        clearSession();
        resolve(grant);
        await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
        expect(useSessionStore.getState().accessToken).toBeNull();
    });
    it('renueva una lectura 401 y repite con el token nuevo', async () => {
        acceptSession(grant);
        mocked
            .mockRejectedValueOnce(new ApiError(401, 'Caducada'))
            .mockResolvedValueOnce({ ...grant, accessToken: 'renewed-token' })
            .mockResolvedValueOnce({ data: [] });
        await expect(apiRequest('/patients')).resolves.toEqual({ data: [] });
        expect(mocked).toHaveBeenLastCalledWith(
            '/patients',
            expect.objectContaining({
                headers: { Authorization: 'Bearer renewed-token' }
            })
        );
    });
    it('no repite escrituras ante un 401', async () => {
        acceptSession(grant);
        mocked.mockRejectedValue(new ApiError(401, 'Caducada'));
        await expect(
            apiRequest('/patients', { method: 'POST', body: '{}' })
        ).rejects.toThrow();
        expect(mocked).toHaveBeenCalledTimes(1);
    });
    it('no renueva ante falta de permisos', async () => {
        acceptSession(grant);
        mocked.mockRejectedValue(new ApiError(403, 'Sin permisos'));
        await expect(apiRequest('/patients')).rejects.toThrow('Sin permisos');
        expect(mocked).toHaveBeenCalledTimes(1);
    });
});
