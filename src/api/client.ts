import { useSessionStore, clearSession } from '../auth/sessionStore';
import { expireSession, refreshSession } from '../auth/sessionClient';
import { ApiError } from './errors';
import { request } from './transport';

export async function apiRequest<T>(
    path: string,
    init: RequestInit = {}
): Promise<T> {
    const original = useSessionStore.getState();
    if (
        !original.accessToken ||
        !original.sessionExpiresAt ||
        Date.now() >= original.sessionExpiresAt
    ) {
        expireSession();
        throw new ApiError(401, 'Tu sesión terminó. Inicia sesión de nuevo.');
    }
    const send = async (token: string) => {
        const result = await request<T>(path, {
            ...init,
            headers: { ...init.headers, Authorization: `Bearer ${token}` }
        });
        if (useSessionStore.getState().revision !== original.revision)
            throw new DOMException('Sesión cambiada', 'AbortError');
        return result;
    };
    try {
        return await send(original.accessToken);
    } catch (error) {
        if (
            !(error instanceof ApiError) ||
            error.status !== 401 ||
            init.signal?.aborted ||
            useSessionStore.getState().revision !== original.revision
        )
            throw error;
        // Solo las lecturas se repiten automáticamente. Una escritura requiere
        // confirmación manual si su respuesta es incierta, para no duplicar registros.
        if (init.method && init.method !== 'GET') throw error;
        if (useSessionStore.getState().accessToken === original.accessToken)
            await refreshSession();
        const current = useSessionStore.getState();
        if (
            !current.accessToken ||
            current.user?.id !== original.user?.id ||
            current.revision !== original.revision
        )
            throw new ApiError(
                401,
                'La sesión cambió. Inicia sesión de nuevo.'
            );
        try {
            return await send(current.accessToken);
        } catch (retryError) {
            if (retryError instanceof ApiError && retryError.status === 401)
                clearSession();
            throw retryError;
        }
    }
}
