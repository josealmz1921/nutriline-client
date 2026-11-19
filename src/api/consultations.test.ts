import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { queryClient } from './queryClient';
import { consultationsQuery } from './consultations';
import { acceptSession, clearSession } from '../auth/sessionStore';
import { assessmentGrant } from '../components/ApiConsultationRegistration/assessmentTestHelpers';

const filters = {
    search: '100%_\\',
    status: 'archived' as const,
    order: 'patient' as const,
    fromDate: '2026-11-19',
    toDate: '2026-11-19'
};
const empty = {
    data: [],
    meta: { page: 2, pageSize: 5, total: 0 },
    summary: { patients: 0, archivedConsultations: 0 }
};
beforeEach(() => {
    queryClient.clear();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
it('envía búsqueda literal, fechas, orden y página a la API con Bearer y cancelación', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(empty)));
    vi.stubGlobal('fetch', fetcher);
    expect(
        await queryClient.fetchQuery(consultationsQuery('account', 2, filters))
    ).toEqual(empty);
    const [url, options] = fetcher.mock.calls[0] as unknown as [
        string,
        RequestInit
    ];
    expect(Object.fromEntries(new URL(url).searchParams)).toEqual({
        page: '2',
        pageSize: '5',
        search: filters.search,
        status: 'archived',
        order: 'patient',
        fromDate: filters.fromDate,
        toDate: filters.toDate
    });
    expect(new Headers(options.headers).get('Authorization')).toBe(
        `Bearer ${assessmentGrant.accessToken}`
    );
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(options.body).toBeUndefined();
});
it('separa caché por cuenta y filtros', () => {
    const first = consultationsQuery('one', 1, filters).queryKey;
    expect(first).not.toEqual(consultationsQuery('two', 1, filters).queryKey);
    expect(first).not.toEqual(consultationsQuery('one', 2, filters).queryKey);
    expect(first).not.toEqual(
        consultationsQuery('one', 1, { ...filters, status: 'all' }).queryKey
    );
});
it('rechaza metadatos inconsistentes y respuestas parciales sin convertirlas en lista vacía', async () => {
    for (const body of [
        { ...empty, summary: undefined },
        { ...empty, meta: { ...empty.meta, page: 1 } },
        { ...empty, meta: { ...empty.meta, total: 100 } },
        { ...empty, summary: { patients: 1, archivedConsultations: 0 } }
    ]) {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(JSON.stringify(body)))
        );
        await expect(
            queryClient.fetchQuery({
                ...consultationsQuery('account', 2, filters),
                retry: false
            })
        ).rejects.toMatchObject({ status: 422 });
        queryClient.clear();
    }
});
