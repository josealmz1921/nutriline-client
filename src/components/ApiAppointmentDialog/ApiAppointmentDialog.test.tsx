import {
    act,
    cleanup,
    fireEvent,
    render,
    renderHook,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import {
    assessmentGrant,
    assessmentPatient
} from '../ApiConsultationRegistration/assessmentTestHelpers';
import { apiAppointmentFixture } from '../ApiAgenda/appointmentTestFixtures';
import ApiAppointmentDialog from './ApiAppointmentDialog';
import { useApiAppointmentDialog } from './useApiAppointmentDialog';
import * as confirmations from '../Dialog/confirmDiscard';
beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});
const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
        <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
);
it('separa paciente, estado, fecha, horario, motivo y notas; los identificadores quedan en detalles técnicos', async () => {
    const row = {
        ...apiAppointmentFixture(),
        status: 'cancelled',
        version: 4,
        startsAt: '2026-11-22T18:00:00Z',
        endsAt: '2026-11-22T19:00:00Z',
        timeZone: 'America/Mexico_City',
        localStartsAt: '2026-11-22T12:00',
        reason: 'Revisión del plan alimentario',
        notes: 'Traer los estudios de laboratorio.'
    };
    const original = structuredClone(row);
    const fetcher = vi.fn(async () => new Response(JSON.stringify(row)));
    vi.stubGlobal('fetch', fetcher);
    render(
        <ApiAppointmentDialog
            id={row.id}
            timeZone="America/Mexico_City"
            onApplied={vi.fn()}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    await screen.findByRole('heading', { name: row.patient.fullName });
    expect(screen.getByText('Cancelada').getAttribute('data-status')).toBe(
        'cancelled'
    );
    expect(screen.getByText('22 de noviembre de 2026')).toBeTruthy();
    expect(screen.getByText('12:00–13:00 h')).toBeTruthy();
    expect(screen.getByText('Horario · Ciudad de México')).toBeTruthy();
    expect(
        screen.getByText(row.reason).previousElementSibling?.textContent
    ).toBe('Motivo');
    expect(
        screen.getByText(row.notes).previousElementSibling?.textContent
    ).toBe('Notas');
    const details = screen
        .getByRole('dialog', { name: 'Cita guardada' })
        .querySelector('details')!;
    expect(details.open).toBe(false);
    expect(details.textContent).toContain(row.id);
    expect(screen.queryByRole('button', { name: 'Cancelar cita' })).toBeNull();
    fireEvent.click(screen.getByText('Detalles técnicos'));
    expect(details.open).toBe(true);
    expect(row).toEqual(original);
    expect(fetcher).toHaveBeenCalledOnce();
});
it('cancelar la salida conserva la cita en edición y confirmar solo cierra, sin guardar', async () => {
    const ask = vi
        .spyOn(confirmations, 'confirmDiscard')
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true);
    const close = vi.fn(),
        fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const { result } = renderHook(
        () => useApiAppointmentDialog(undefined, vi.fn(), close),
        { wrapper }
    );
    await act(async () => {
        await result.current.close();
    });
    expect(close).not.toHaveBeenCalled();
    expect(result.current.editing).toBe(true);
    await act(async () => {
        await result.current.close();
    });
    expect(close).toHaveBeenCalledOnce();
    expect(ask).toHaveBeenCalledTimes(2);
    expect(fetcher).not.toHaveBeenCalled();
});
it('una confirmación tardía después de cambiar la sesión no cierra la vista actual', async () => {
    let finish!: (value: boolean) => void;
    vi.spyOn(confirmations, 'confirmDiscard').mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const close = vi.fn();
    const { result } = renderHook(
        () => useApiAppointmentDialog(undefined, vi.fn(), close),
        { wrapper }
    );
    let request!: Promise<void>;
    act(() => {
        request = result.current.close();
    });
    act(() => {
        clearSession();
        acceptSession(assessmentGrant);
    });
    await act(async () => {
        finish(true);
        await request;
    });
    expect(close).not.toHaveBeenCalled();
});
it('confirmación explícita guarda estado sin crear consulta y exige revisar antes de enviar', async () => {
    const row = apiAppointmentFixture(),
        applied = vi.fn(),
        writes: RequestInit[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: unknown, init?: RequestInit) => {
            if (init?.method === 'POST') {
                writes.push(init);
                return new Response(
                    JSON.stringify({ ...row, version: 2, status: 'confirmed' })
                );
            }
            return new Response(JSON.stringify(row));
        })
    );
    render(
        <ApiAppointmentDialog
            id={row.id}
            timeZone="UTC"
            onApplied={applied}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Confirmar cita' })
    );
    expect(writes).toHaveLength(0);
    fireEvent.click(
        screen.getByRole('button', { name: 'Confirmar y guardar cita' })
    );
    await waitFor(() => expect(applied).toHaveBeenCalledOnce());
    expect(JSON.parse(String(writes[0].body))).toMatchObject({
        status: 'confirmed',
        expectedVersion: 1
    });
    expect(JSON.parse(String(writes[0].body))).not.toHaveProperty(
        'consultation'
    );
});
it('respuesta perdida bloquea cierre/edición y reenvía exactamente la misma operación', async () => {
    const row = apiAppointmentFixture(),
        writes: string[] = [],
        applied = vi.fn(),
        close = vi.fn();
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: unknown, init?: RequestInit) => {
            if (init?.method === 'POST') {
                writes.push(String(init.body));
                if (writes.length === 1)
                    throw new TypeError('Respuesta perdida');
                return new Response(
                    JSON.stringify({ ...row, status: 'cancelled', version: 2 })
                );
            }
            return new Response(JSON.stringify(row));
        })
    );
    render(
        <ApiAppointmentDialog
            id={row.id}
            timeZone="UTC"
            onApplied={applied}
            onClose={close}
        />,
        { wrapper }
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Cancelar cita' })
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Confirmar y guardar cita' })
    );
    const retry = await screen.findByRole('button', {
        name: 'Reintentar la misma operación'
    });
    expect(
        (
            screen.getByRole('button', {
                name: 'Volver sin guardar'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(
        (
            screen.getByRole('button', {
                name: 'Volver a la agenda'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    fireEvent.click(retry);
    await waitFor(() => expect(applied).toHaveBeenCalledOnce());
    expect(writes[0]).toBe(writes[1]);
    expect(close).not.toHaveBeenCalled();
});
it('un conflicto conserva revisión y bloquea sobrescritura sin reintento automático', async () => {
    const row = apiAppointmentFixture(),
        writes: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: unknown, init?: RequestInit) => {
            if (init?.method === 'POST') {
                writes.push(String(init.body));
                return new Response(
                    JSON.stringify({
                        error: { message: 'La cita cambió en otra pestaña' }
                    }),
                    { status: 409 }
                );
            }
            return new Response(JSON.stringify(row));
        })
    );
    render(
        <ApiAppointmentDialog
            id={row.id}
            timeZone="UTC"
            onApplied={vi.fn()}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Cancelar cita' })
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Confirmar y guardar cita' })
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
        'cambió en otra pestaña'
    );
    expect(writes).toHaveLength(1);
    expect(
        (
            screen.getByRole('button', {
                name: 'Confirmar y guardar cita'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
});
it('nueva cita no guarda al revisar y volver revoca la revisión anterior', async () => {
    const row = apiAppointmentFixture(),
        mock = vi.fn().mockResolvedValue(new Response(JSON.stringify(row)));
    vi.stubGlobal('fetch', mock);
    const { result } = renderHook(
        () => useApiAppointmentDialog(undefined, vi.fn(), vi.fn()),
        { wrapper }
    );
    act(() =>
        result.current.review({
            patientId: assessmentPatient.id,
            patientUpdatedAt: assessmentPatient.updatedAt,
            startsAt: row.startsAt,
            localStartsAt: row.localStartsAt,
            timeZone: 'UTC',
            durationMinutes: 60,
            reason: row.reason,
            notes: ''
        })
    );
    expect(mock).not.toHaveBeenCalled();
    act(() => result.current.back());
    act(() => result.current.save());
    expect(mock).not.toHaveBeenCalled();
});
