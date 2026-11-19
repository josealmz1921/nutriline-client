import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { acceptSession, clearSession } from '../auth/sessionStore';
import { assessmentGrant } from '../components/ApiConsultationRegistration/assessmentTestHelpers';
import { apiAppointmentFixture } from '../components/ApiAgenda/appointmentTestFixtures';
import { appointmentsQuery, writeAppointment } from './appointments';
beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
});
it('carga todas las páginas antes de devolver eventos, no solo la primera', async () => {
    const first = apiAppointmentFixture(),
        second = { ...first, id: 'second-appointment' };
    const mock = vi
        .fn()
        .mockResolvedValueOnce(
            new Response(JSON.stringify({ data: [first], meta: { total: 2 } }))
        )
        .mockResolvedValueOnce(
            new Response(JSON.stringify({ data: [second], meta: { total: 2 } }))
        );
    vi.stubGlobal('fetch', mock);
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false } }
    });
    const rows = await client.fetchQuery(
        appointmentsQuery(
            'account',
            '2026-11-01T00:00:00Z',
            '2026-12-01T00:00:00Z',
            '',
            ''
        )
    );
    expect(rows).toHaveLength(2);
    expect(mock).toHaveBeenCalledTimes(2);
    client.clear();
});
it('no presenta un calendario parcial si cambian totales o se repiten citas', async () => {
    const first = apiAppointmentFixture();
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockImplementation(() =>
                Promise.resolve(
                    new Response(
                        JSON.stringify({ data: [first], meta: { total: 2 } })
                    )
                )
            )
    );
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false } }
    });
    await expect(
        client.fetchQuery(
            appointmentsQuery(
                'account',
                '2026-11-01T00:00:00Z',
                '2026-12-01T00:00:00Z',
                '',
                ''
            )
        )
    ).rejects.toThrow('cambió durante');
    client.clear();
});
it('éxito incompleto de escritura es incierto, sin reintento automático', async () => {
    const mock = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', mock);
    await expect(
        writeAppointment(
            'status',
            {
                status: 'cancelled',
                expectedVersion: 1,
                clientRequestId: 'fixed-reference'
            },
            'synthetic-appointment'
        )
    ).rejects.toThrow('puede haberse completado');
    expect(mock).toHaveBeenCalledOnce();
});
