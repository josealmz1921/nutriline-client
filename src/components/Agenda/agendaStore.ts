import { create } from 'zustand';
import { demoAppointments } from './demoAppointments';
import {
    activeAppointment,
    parseAppointmentTime,
    validateAppointment,
    type Appointment,
    type AppointmentStatus
} from './agendaModel';

type ChangeResult =
    { ok: true; appointment: Appointment } | { ok: false; message: string };
interface AgendaState {
    appointments: Appointment[];
    applyDraft: (values: Record<string, unknown>, id?: string) => ChangeResult;
    changeStatus: (id: string, status: AppointmentStatus) => ChangeResult;
}
// Solo memoria: compartido por las vistas y conservado al navegar, sin persist().
export const useAgendaStore = create<AgendaState>((set, get) => ({
    appointments: demoAppointments(),
    applyDraft: (values, id) => {
        const { appointments } = get();
        const existing = id
            ? appointments.find((item) => item.id === id)
            : undefined;
        if (id && (!existing || !activeAppointment(existing)))
            return {
                ok: false,
                message:
                    'Esta cita ya no admite reprogramación. Revisa su estado actual.'
            };
        const errors = validateAppointment(values, appointments, id);
        if (Object.keys(errors).length)
            return { ok: false, message: Object.values(errors).join(' ') };
        const startsAt = parseAppointmentTime(values.startsAt)!.toISOString();
        const appointment: Appointment = {
            id: existing?.id || `LOCAL-${crypto.randomUUID()}`,
            patientId: String(values.patientId).trim(),
            startsAt,
            endsAt: new Date(
                Date.parse(startsAt) + Number(values.duration) * 60000
            ).toISOString(),
            reason: String(values.reason).trim(),
            notes: typeof values.notes === 'string' ? values.notes.trim() : '',
            status: existing?.status || 'scheduled'
        };
        set({
            appointments: existing
                ? appointments.map((item) =>
                      item.id === id ? appointment : item
                  )
                : [...appointments, appointment]
        });
        return { ok: true, appointment };
    },
    changeStatus: (id, status) => {
        const appointment = get().appointments.find((item) => item.id === id);
        if (!appointment || !activeAppointment(appointment))
            return {
                ok: false,
                message: 'Esta cita ya no admite cambios de estado.'
            };
        if (
            !['confirmed', 'cancelled', 'attended', 'noShow'].includes(
                status
            ) ||
            status === appointment.status
        )
            return {
                ok: false,
                message: 'Selecciona un cambio de estado válido.'
            };
        if (
            ['attended', 'noShow'].includes(status) &&
            Date.parse(appointment.startsAt) > Date.now()
        )
            return {
                ok: false,
                message:
                    'No puedes marcar asistencia o inasistencia antes del inicio de la cita.'
            };
        const updated = { ...appointment, status };
        set({
            appointments: get().appointments.map((item) =>
                item.id === id ? updated : item
            )
        });
        return { ok: true, appointment: updated };
    }
}));
