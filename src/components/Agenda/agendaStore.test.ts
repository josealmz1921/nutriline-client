import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAgendaStore } from './agendaStore';
import { demoAppointments } from './demoAppointments';

const now = new Date(2026, 10, 13, 8);
const valid = () => ({
    patientId: 'DEMO-001',
    startsAt: '2026-11-13T14:00',
    duration: '60',
    reason: 'Cita ficticia',
    notes: ''
});
beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    useAgendaStore.setState({ appointments: demoAppointments(now) });
});
afterEach(() => vi.useRealTimers());

describe('Agenda en memoria', () => {
    it('añade y reprograma conservando el identificador sin tocar consultas/pacientes', () => {
        const store = useAgendaStore.getState();
        const added = store.applyDraft(valid());
        expect(added.ok).toBe(true);
        if (!added.ok) return;
        expect(useAgendaStore.getState().appointments).toHaveLength(7);
        expect(added.appointment.status).toBe('scheduled');
        const edited = store.applyDraft(
            { ...valid(), startsAt: '2026-11-13T15:00' },
            added.appointment.id
        );
        expect(edited.ok).toBe(true);
        if (edited.ok) expect(edited.appointment.id).toBe(added.appointment.id);
        expect(useAgendaStore.getState().appointments).toHaveLength(7);
    });
    it('vuelve a comprobar cruces al aplicar y no muta la agenda en caso de error', () => {
        const before = useAgendaStore.getState().appointments;
        const result = useAgendaStore
            .getState()
            .applyDraft({ ...valid(), startsAt: '2026-11-13T09:00' });
        expect(result.ok).toBe(false);
        expect(useAgendaStore.getState().appointments).toBe(before);
        expect(
            useAgendaStore.getState().applyDraft(valid(), 'NO-EXISTE').ok
        ).toBe(false);
    });
    it('cancelar libera el espacio, conserva el registro y cierra su edición', () => {
        const store = useAgendaStore.getState();
        expect(store.changeStatus('DEMO-A001', 'cancelled').ok).toBe(true);
        expect(
            store.applyDraft({ ...valid(), startsAt: '2026-11-13T09:00' }).ok
        ).toBe(true);
        expect(store.applyDraft(valid(), 'DEMO-A001').ok).toBe(false);
        expect(store.changeStatus('DEMO-A001', 'confirmed').ok).toBe(false);
        expect(
            useAgendaStore
                .getState()
                .appointments.find((item) => item.id === 'DEMO-A001')?.status
        ).toBe('cancelled');
    });
    it('no marca asistencia futura ni crea consulta al confirmar asistencia o inasistencia', () => {
        const store = useAgendaStore.getState();
        expect(store.changeStatus('DEMO-A002', 'confirmed').ok).toBe(true);
        expect(store.changeStatus('DEMO-A001', 'attended').ok).toBe(false);
        vi.setSystemTime(new Date(2026, 10, 13, 18));
        expect(store.changeStatus('DEMO-A001', 'attended').ok).toBe(true);
        expect(store.changeStatus('DEMO-A002', 'noShow').ok).toBe(true);
        expect(useAgendaStore.getState().appointments).toHaveLength(6);
        expect(store.changeStatus('DEMO-A001', 'noShow').ok).toBe(false);
    });
});
