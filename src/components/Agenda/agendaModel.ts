import { demoPatients } from '../Patients/demoPatients';
import { localDateTime } from '../ConsultationRegistration/consultationValidation';

export const appointmentStatuses = [
    { value: 'scheduled', label: 'Programada' },
    { value: 'confirmed', label: 'Confirmada' },
    { value: 'attended', label: 'Asistió' },
    { value: 'noShow', label: 'No asistió' },
    { value: 'cancelled', label: 'Cancelada' }
] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number]['value'];
export interface Appointment {
    id: string;
    patientId: string;
    startsAt: string;
    endsAt: string;
    reason: string;
    notes: string;
    status: AppointmentStatus;
}
export interface AppointmentDraft {
    patientId: string;
    startsAt: string;
    duration: string;
    reason: string;
    notes: string;
}
export type AgendaView = 'month' | 'week' | 'day' | 'list';
export const activeAppointment = (appointment: Appointment) =>
    ['scheduled', 'confirmed'].includes(appointment.status);
export const patientForAppointment = (appointment: Appointment) =>
    demoPatients.find((patient) => patient.id === appointment.patientId);
export const statusLabel = (status: AppointmentStatus) =>
    appointmentStatuses.find((item) => item.value === status)!.label;
export const agendaDate = (date: Date) => localDateTime(date).slice(0, 10);
export const agendaTime = (date: string) =>
    new Date(date).toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
export const agendaDateLabel = (date: string) =>
    new Date(date).toLocaleDateString('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
const text = (value: unknown) =>
    typeof value === 'string' ? value.trim() : '';

export function parseAppointmentTime(value: unknown): Date | null {
    const raw = text(value);
    if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ||
        Number(raw.slice(0, 4)) < 1000
    )
        return null;
    const date = new Date(raw);
    if (!Number.isFinite(date.getTime()) || localDateTime(date) !== raw)
        return null;
    // No elegir silenciosamente una de las dos horas repetidas al terminar el DST.
    for (const minutes of [30, 60, 90, 120]) {
        if (localDateTime(new Date(date.getTime() + minutes * 60000)) === raw)
            return null;
    }
    return date;
}
export function appointmentConflict(
    start: Date,
    end: Date,
    appointments: readonly Appointment[],
    excludeId?: string
) {
    return appointments.find(
        (item) =>
            item.id !== excludeId &&
            activeAppointment(item) &&
            start.getTime() < Date.parse(item.endsAt) &&
            end.getTime() > Date.parse(item.startsAt)
    );
}
export function validateAppointment(
    values: Record<string, unknown>,
    appointments: readonly Appointment[],
    excludeId?: string,
    now = new Date()
) {
    const errors: Record<string, string> = {};
    const patient = demoPatients.find(
        (item) => item.id === text(values.patientId)
    );
    if (!patient || patient.status !== 'active')
        errors.patientId =
            'Selecciona un paciente activo del directorio de demostración.';
    const start = parseAppointmentTime(values.startsAt);
    const duration = Number(text(values.duration));
    if (!/^\d+$/.test(text(values.duration)) || duration < 5 || duration > 480)
        errors.duration = 'Usa una duración de 5 a 480 minutos enteros.';
    if (!start)
        errors.startsAt =
            'Selecciona una fecha y hora válidas y no ambiguas en la zona del navegador.';
    else if (start.getTime() <= now.getTime())
        errors.startsAt = 'La cita debe comenzar en una fecha y hora futuras.';
    if (!errors.startsAt && !errors.duration && start) {
        const end = new Date(start.getTime() + duration * 60000);
        if (agendaDate(end) !== agendaDate(start))
            errors.duration =
                'La cita debe terminar el mismo día; ajusta el horario o la duración.';
        else if (appointmentConflict(start, end, appointments, excludeId))
            errors.startsAt =
                'Este horario se cruza con otra cita programada o confirmada, aunque no aparezca en el filtro.';
    }
    if (!text(values.reason)) errors.reason = 'Captura el motivo de la cita.';
    else if (text(values.reason).length > 500)
        errors.reason = 'Usa hasta 500 caracteres para el motivo.';
    if (text(values.notes).length > 2000)
        errors.notes = 'Usa hasta 2000 caracteres para las notas.';
    return errors;
}
export function appointmentDraft(
    appointment?: Appointment,
    slot?: { start: Date; end: Date }
): AppointmentDraft {
    if (appointment)
        return {
            patientId: appointment.patientId,
            startsAt: localDateTime(new Date(appointment.startsAt)),
            duration: String(
                (Date.parse(appointment.endsAt) -
                    Date.parse(appointment.startsAt)) /
                    60000
            ),
            reason: appointment.reason,
            notes: appointment.notes
        };
    return {
        patientId: '',
        startsAt: slot ? localDateTime(slot.start) : '',
        duration: slot
            ? String(
                  Math.max(
                      5,
                      Math.min(
                          480,
                          Math.round(
                              (slot.end.getTime() - slot.start.getTime()) /
                                  60000
                          )
                      )
                  )
              )
            : '60',
        reason: '',
        notes: ''
    };
}
export function filterAppointments(
    appointments: readonly Appointment[],
    query: string,
    status: string
) {
    const normalize = (value: string) =>
        value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('es-MX');
    const term = normalize(query.trim());
    return appointments
        .filter(
            (item) =>
                (!status || item.status === status) &&
                (!term ||
                    normalize(
                        `${patientForAppointment(item)?.name || ''} ${item.patientId} ${item.reason}`
                    ).includes(term))
        )
        .sort(
            (a, b) =>
                a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id)
        );
}
