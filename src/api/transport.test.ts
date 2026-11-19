import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiUrl, isApiMode } from './config';
import { request } from './transport';
import { ApiError } from './errors';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});
describe('Configuración y transporte API', () => {
    it('separa demo y API explícitamente', () => {
        vi.stubEnv('VITE_DATA_SOURCE', 'api');
        expect(isApiMode()).toBe(true);
        vi.stubEnv('VITE_DATA_SOURCE', 'demo');
        expect(isApiMode()).toBe(false);
    });
    it('rechaza URLs con credenciales y rutas externas', () => {
        expect(() => apiUrl('//otro.example')).toThrow();
        vi.stubEnv('VITE_API_URL', 'https://user:secret@example.test/api');
        expect(() => apiUrl('/patients')).toThrow();
    });
    it('envía cookies sin cachear y propaga abort', async () => {
        const fetch = vi
            .fn()
            .mockResolvedValue(new Response('{"data":[]}', { status: 200 }));
        vi.stubGlobal('fetch', fetch);
        const controller = new AbortController();
        await expect(
            request('/patients', { signal: controller.signal })
        ).resolves.toEqual({ data: [] });
        expect(fetch).toHaveBeenCalledWith(
            'http://localhost:3001/api/v1/patients',
            expect.objectContaining({
                credentials: 'include',
                cache: 'no-store'
            })
        );
    });
    it('conserva el error estructurado y su referencia', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValue(
                    new Response(
                        JSON.stringify({
                            error: {
                                message: 'Sin permiso',
                                requestId: 'req-test'
                            }
                        }),
                        { status: 403 }
                    )
                )
        );
        await expect(request('/patients')).rejects.toMatchObject({
            status: 403,
            message: 'Sin permiso',
            requestId: 'req-test'
        });
    });
    it('no convierte errores de red en listas demo', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
        );
        await expect(request('/patients')).rejects.toBeInstanceOf(ApiError);
    });
    it('rechaza JSON inválido en respuestas satisfactorias', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response('<html/>'))
        );
        await expect(request('/patients')).rejects.toMatchObject({
            status: 502
        });
    });
    it('admite logout sin contenido', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
        );
        await expect(
            request('/auth/logout', { method: 'POST' })
        ).resolves.toBeUndefined();
    });
    it('respeta la cancelación sin envolverla como fallo de red', async () => {
        const controller = new AbortController();
        controller.abort();
        vi.stubGlobal(
            'fetch',
            vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError'))
        );
        await expect(
            request('/patients', { signal: controller.signal })
        ).rejects.toMatchObject({ name: 'AbortError' });
    });
});
