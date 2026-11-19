import { apiUrl } from './config';
import { ApiError } from './errors';

// No logs, persisted caches or implicit write retries. Abort propagates to fetch.
export async function request<T>(
    path: string,
    init: RequestInit = {}
): Promise<T> {
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    if (init.signal?.aborted) controller.abort();
    init.signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 20000);
    try {
        const response = await fetch(apiUrl(path), {
            ...init,
            signal: controller.signal,
            credentials: 'include',
            cache: 'no-store',
            headers: {
                Accept: 'application/json',
                ...(init.body ? { 'Content-Type': 'application/json' } : {}),
                ...init.headers
            }
        });
        if (response.status === 204) return undefined as T;
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
            const envelope =
                body && typeof body === 'object' && 'error' in body
                    ? body.error
                    : null;
            const details =
                envelope && typeof envelope === 'object'
                    ? (envelope as Record<string, unknown>)
                    : {};
            throw new ApiError(
                response.status,
                typeof details.message === 'string'
                    ? details.message
                    : `La API respondió con un error (${response.status}).`,
                typeof details.requestId === 'string'
                    ? details.requestId
                    : undefined
            );
        }
        if (body === null)
            throw new ApiError(
                502,
                'La API no devolvió una respuesta JSON válida.'
            );
        return body as T;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (init.signal?.aborted)
            throw new DOMException('Petición cancelada', 'AbortError');
        throw new ApiError(
            0,
            timedOut
                ? 'La API tardó demasiado en responder. Reintenta manualmente.'
                : 'No pudimos conectar con la API. Revisa la conexión y vuelve a intentarlo.'
        );
    } finally {
        clearTimeout(timer);
        init.signal?.removeEventListener('abort', abort);
    }
}
