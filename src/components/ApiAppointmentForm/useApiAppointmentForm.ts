import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { useSessionStore } from '../../auth/sessionStore';
import { patientsQuery, type ApiPatient } from '../../api/clinical';
import type { ApiAppointment, AppointmentInput } from '../../api/appointments';
import { appointmentDraft, parseAppointmentTime } from '../Agenda/agendaModel';
export function useApiAppointmentForm(
    saved: ApiAppointment | undefined,
    slot: { start: Date; end: Date } | undefined,
    timeZone: string,
    onReview: (input: AppointmentInput) => void
) {
    const account = useSessionStore((state) => state.user?.id || '');
    const [initial] = useState(() => ({
        saved: saved ? structuredClone(saved) : undefined,
        values: appointmentDraft(saved, slot)
    }));
    const [search, setSearch] = useState(''),
        [term, setTerm] = useState(''),
        [page, setPage] = useState(1);
    const [patient, setPatient] = useState<ApiPatient | null>(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const timer = window.setTimeout(() => {
            setTerm(search.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [search]);
    const patients = useQuery({
        ...patientsQuery(account, page, term, false),
        enabled: Boolean(account && !initial.saved)
    });
    const validate = (values: Record<string, unknown>) => {
        const errors: Record<string, string> = {},
            start = parseAppointmentTime(values.startsAt),
            duration = String(values.duration ?? '');
        if (!start || start.getTime() <= Date.now())
            errors.startsAt =
                'Selecciona una fecha futura válida y no ambigua en la zona del navegador.';
        if (
            !/^\d+$/.test(duration) ||
            Number(duration) < 5 ||
            Number(duration) > 480
        )
            errors.duration = 'Usa de 5 a 480 minutos enteros.';
        if (
            start &&
            !errors.duration &&
            new Date(
                start.getTime() + Number(duration) * 60000
            ).toDateString() !== start.toDateString()
        )
            errors.duration = 'La cita debe terminar el mismo día.';
        if (
            typeof values.reason !== 'string' ||
            !values.reason.trim() ||
            values.reason.trim().length > 500
        )
            errors.reason = 'Captura un motivo de hasta 500 caracteres.';
        if (String(values.notes ?? '').length > 2000)
            errors.notes = 'Usa hasta 2000 caracteres.';
        return errors;
    };
    const submit = ({ values }: FormState) => {
        if (Object.keys(validate(values)).length) return;
        if (!initial.saved && !patient) {
            setError(
                'Selecciona un paciente activo del servidor antes de revisar.'
            );
            return;
        }
        setError('');
        onReview({
            startsAt: parseAppointmentTime(values.startsAt)!.toISOString(),
            localStartsAt: String(values.startsAt),
            durationMinutes: Number(values.duration),
            timeZone,
            reason: String(values.reason).trim(),
            notes: String(values.notes ?? ''),
            ...(initial.saved
                ? { expectedVersion: initial.saved.version }
                : {
                      patientId: patient!.id,
                      patientUpdatedAt: patient!.updatedAt
                  })
        });
    };
    return {
        initial,
        search,
        searching: search.trim() !== term,
        setSearch,
        page,
        setPage,
        patients,
        patient,
        choosePatient: (row: ApiPatient) => {
            setPatient(row);
            setError('');
        },
        error,
        validate,
        submit
    };
}
