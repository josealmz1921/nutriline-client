import { describe, expect, it } from 'vitest';
import {
    appointmentConflict,
    appointmentDraft,
    filterAppointments,
    parseAppointmentTime,
    validateAppointment
} from './agendaModel';
import { demoAppointments } from './demoAppointments';

const now = new Date(2026, 10, 13, 8);
const appointments = demoAppointments(now);
const valid = () => ({
    patientId: 'DEMO-001',
    startsAt: '2026-11-13T14:00',
    duration: '60',
    reason: 'Ejemplo ficticio de cita',
    notes: ''
});

describe('Validación de citas', () => {
    it('requiere paciente activo, inicio futuro, duración y motivo válidos', () => {
        expect(
            validateAppointment(valid(), appointments, undefined, now)
        ).toEqual({});
        expect(
            validateAppointment({}, appointments, undefined, now)
        ).toHaveProperty('patientId');
        expect(
            validateAppointment(
                { ...valid(), patientId: 'DEMO-011' },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('patientId');
        expect(
            validateAppointment(
                { ...valid(), patientId: 'inventado' },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('patientId');
        expect(
            validateAppointment(
                { ...valid(), startsAt: '2026-11-12T14:00' },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('startsAt');
        for (const duration of ['0', '-1', '1.5', '481', '1e2'])
            expect(
                validateAppointment(
                    { ...valid(), duration },
                    appointments,
                    undefined,
                    now
                )
            ).toHaveProperty('duration');
        expect(
            validateAppointment(
                { ...valid(), reason: ' '.repeat(3) },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('reason');
        expect(
            validateAppointment(
                { ...valid(), notes: 'x'.repeat(2001) },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('notes');
    });
    it('rechaza fechas inexistentes y citas que atraviesan medianoche', () => {
        expect(parseAppointmentTime('2026-02-30T12:00')).toBeNull();
        expect(parseAppointmentTime('2026-11-13T25:00')).toBeNull();
        expect(parseAppointmentTime('2026-11-13T12:00Z')).toBeNull();
        expect(
            validateAppointment(
                { ...valid(), startsAt: '2026-11-13T23:30' },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('duration');
    });
    it('detecta cruces parciales, contenidos y envolventes; permite límites contiguos', () => {
        for (const [start, end] of [
            ['08:45', '09:15'],
            ['09:15', '09:30'],
            ['08:45', '10:15']
        ])
            expect(
                appointmentConflict(
                    new Date(`2026-11-13T${start}`),
                    new Date(`2026-11-13T${end}`),
                    appointments
                )?.id
            ).toBe('DEMO-A001');
        expect(
            appointmentConflict(
                new Date('2026-11-13T10:00'),
                new Date('2026-11-13T11:00'),
                appointments
            )
        ).toBeUndefined();
        expect(
            appointmentConflict(
                new Date('2026-11-13T09:00'),
                new Date('2026-11-13T10:00'),
                appointments,
                'DEMO-A001'
            )
        ).toBeUndefined();
        expect(
            validateAppointment(
                { ...valid(), startsAt: '2026-11-13T09:30' },
                appointments,
                undefined,
                now
            )
        ).toHaveProperty('startsAt');
    });
    it('las citas canceladas o cerradas no bloquean horarios; no confunde filtros con disponibilidad', () => {
        const cancelled = appointments.find(
            (item) => item.status === 'cancelled'
        )!;
        expect(
            appointmentConflict(
                new Date(cancelled.startsAt),
                new Date(cancelled.endsAt),
                appointments
            )
        ).toBeUndefined();
        expect(
            filterAppointments(appointments, 'sofia', 'scheduled').map(
                (item) => item.patientId
            )
        ).toEqual(['DEMO-003']);
        expect(
            filterAppointments(appointments, 'DEMO-001', 'cancelled')
        ).toEqual([]);
        expect(
            validateAppointment(
                { ...valid(), startsAt: '2026-11-13T09:30' },
                appointments,
                undefined,
                now
            ).startsAt
        ).toContain('aunque no aparezca en el filtro');
    });
    it('preserva horas locales al convertir el registro ISO en formulario y no muta fixtures', () => {
        const before = JSON.stringify(appointments);
        const draft = appointmentDraft(appointments[0]);
        expect(draft.startsAt).toBe('2026-11-13T09:00');
        expect(draft.duration).toBe('60');
        expect(parseAppointmentTime(draft.startsAt)?.toISOString()).toBe(
            appointments[0].startsAt
        );
        filterAppointments(appointments, '', '');
        expect(JSON.stringify(appointments)).toBe(before);
    });
});
