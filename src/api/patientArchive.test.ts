import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { archivePatient, reactivatePatient } from './patientArchive';
import { acceptSession, clearSession } from '../auth/sessionStore';
import { assessmentGrant } from '../components/ApiConsultationRegistration/assessmentTestHelpers';
import {
    archivePatientFixture,
    archivedPatientFixture
} from '../components/ApiPatientArchive/archiveTestFixtures';

beforeEach(() => {
    acceptSession(assessmentGrant);
});
afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
});
it('envía una sola escritura con cuerpo vacío, Bearer y sin datos de identidad', async () => {
    const fetcher = vi.fn<
        (url: string, init: RequestInit) => Promise<Response>
    >(async () => new Response(JSON.stringify(archivedPatientFixture)));
    vi.stubGlobal('fetch', fetcher);
    expect(await archivePatient(archivePatientFixture.id)).toEqual(
        archivedPatientFixture
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toContain(`/patients/${archivePatientFixture.id}/archive`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
    expect(new Headers(init.headers).get('Authorization')).toBe(
        `Bearer ${assessmentGrant.accessToken}`
    );
});
it('un éxito incompleto, activo o de otro paciente no confirma el archivo', async () => {
    for (const body of [
        {},
        archivePatientFixture,
        {
            ...archivedPatientFixture,
            id: '30000000-0000-4000-8000-000000000002'
        },
        { ...archivedPatientFixture, archivedAt: 'inválido' }
    ]) {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(JSON.stringify(body)))
        );
        await expect(
            archivePatient(archivePatientFixture.id)
        ).rejects.toBeInstanceOf(Error);
    }
});
it('un 401 no renueva ni repite la escritura automáticamente', async () => {
    const fetcher = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(
        archivePatient(archivePatientFixture.id)
    ).rejects.toMatchObject({ status: 401 });
    expect(fetcher).toHaveBeenCalledTimes(1);
});
it('reactiva enviando solo la versión revisada al endpoint propio y exige estado activo confirmado', async () => {
    const fetcher = vi.fn<
        (url: string, init: RequestInit) => Promise<Response>
    >(
        async () =>
            new Response(
                JSON.stringify({
                    ...archivePatientFixture,
                    updatedAt: '2026-11-19T14:00:00.000Z'
                })
            )
    );
    vi.stubGlobal('fetch', fetcher);
    const result = await reactivatePatient(
        archivedPatientFixture.id,
        archivedPatientFixture.updatedAt
    );
    expect(result.archivedAt).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toContain(`/patients/${archivePatientFixture.id}/reactivate`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
        expectedUpdatedAt: archivedPatientFixture.updatedAt
    });
    for (const body of [
        {},
        archivedPatientFixture,
        { ...archivePatientFixture, id: '30000000-0000-4000-8000-000000000002' }
    ]) {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(JSON.stringify(body)))
        );
        await expect(
            reactivatePatient(
                archivedPatientFixture.id,
                archivedPatientFixture.updatedAt
            )
        ).rejects.toBeInstanceOf(Error);
    }
});
