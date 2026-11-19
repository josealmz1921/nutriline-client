import { ApiError, errorMessage } from '../api/errors';
import { request } from '../api/transport';
import {
    acceptSession,
    clearSession,
    useSessionStore,
    type SessionGrant
} from './sessionStore';

let refreshPromise: Promise<void> | null = null;
let channel: BroadcastChannel | null = null;
function announce(type: 'signed-out' | 'account-changed') {
    if (typeof BroadcastChannel !== 'function') return;
    const target = channel ?? new BroadcastChannel('nutriline-session');
    target.postMessage({ type });
    if (!channel) target.close();
}
export function connectSessionChannel() {
    if (typeof BroadcastChannel !== 'function') return () => {};
    channel ??= new BroadcastChannel('nutriline-session');
    const active = channel;
    active.onmessage = (event) => {
        if (
            event.data?.type === 'signed-out' ||
            event.data?.type === 'account-changed'
        )
            clearSession();
    };
    return () => {
        if (channel === active) {
            active.close();
            channel = null;
        }
    };
}
function readGrant(raw: unknown): SessionGrant {
    const grant = raw as Partial<SessionGrant> | null;
    if (
        typeof grant?.sessionExpiresAt !== 'string' ||
        !Number.isFinite(Date.parse(grant.sessionExpiresAt)) ||
        Date.parse(grant.sessionExpiresAt) <= Date.now()
    )
        throw new ApiError(401, 'Tu sesión terminó. Inicia sesión de nuevo.');
    if (
        !grant ||
        typeof grant.accessToken !== 'string' ||
        !grant.accessToken ||
        grant.tokenType !== 'Bearer' ||
        typeof grant.expiresIn !== 'number' ||
        !grant.user?.id ||
        !grant.user.email ||
        !['ADMIN', 'NUTRITIONIST'].includes(grant.user.role)
    )
        throw new ApiError(
            502,
            'La respuesta de sesión no tiene un formato válido.'
        );
    return grant as SessionGrant;
}
const checkRevision = (revision: number) => {
    if (useSessionStore.getState().revision !== revision)
        throw new DOMException(
            'La sesión cambió durante la operación',
            'AbortError'
        );
};
async function authLock<T>(
    operation: () => Promise<T>,
    required = false
): Promise<T> {
    if (typeof navigator !== 'undefined' && navigator.locks?.request)
        return navigator.locks.request('nutriline-auth-cookie', operation);
    if (required)
        throw new ApiError(
            0,
            'Este navegador no permite coordinar la renovación segura entre pestañas. Inicia sesión de nuevo.'
        );
    return operation();
}
export async function loginSession(
    email: string,
    password: string
): Promise<void> {
    clearSession();
    const revision = useSessionStore.getState().revision;
    const grant = await authLock(async () => {
        checkRevision(revision);
        return readGrant(
            await request('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            })
        );
    });
    checkRevision(revision);
    acceptSession(grant);
    announce('account-changed');
}
export function refreshSession(): Promise<void> {
    if (refreshPromise) return refreshPromise;
    const revision = useSessionStore.getState().revision;
    useSessionStore.setState({ phase: 'restoring' });
    const promise = authLock(async () => {
        checkRevision(revision);
        const grant = readGrant(
            await request('/auth/refresh', { method: 'POST', body: '{}' })
        );
        checkRevision(revision);
        acceptSession(grant);
    }, true)
        .catch((error) => {
            if (useSessionStore.getState().revision === revision) {
                const anonymous =
                    error instanceof ApiError &&
                    [401, 403].includes(error.status);
                clearSession(
                    'anonymous',
                    anonymous
                        ? 'Tu sesión terminó. Inicia sesión de nuevo.'
                        : `No pudimos comprobar tu sesión. Inicia sesión de nuevo. ${errorMessage(error)}`
                );
                announce('signed-out');
            }
            throw error;
        })
        .finally(() => {
            if (refreshPromise === promise) refreshPromise = null;
        });
    refreshPromise = promise;
    return promise;
}
export async function logoutSession(): Promise<void> {
    clearSession();
    announce('signed-out');
    const revision = useSessionStore.getState().revision;
    try {
        await authLock(async () => {
            checkRevision(revision);
            await request('/auth/logout', { method: 'POST', body: '{}' });
        });
        checkRevision(revision);
        clearSession();
    } catch (error) {
        if (useSessionStore.getState().revision === revision)
            clearSession(
                'anonymous',
                `El servidor no confirmó el cierre de sesión. ${errorMessage(error)}`
            );
        throw error;
    }
}
export function expireSession() {
    clearSession('anonymous', 'Tu sesión terminó. Inicia sesión de nuevo.');
    announce('signed-out');
}
export function endPasswordSession(notice: string) {
    clearSession('anonymous', notice);
    announce('signed-out');
}
