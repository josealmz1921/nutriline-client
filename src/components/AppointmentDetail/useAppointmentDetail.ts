import { useEffect, useState } from 'react';
import { useAgendaStore } from '../Agenda/agendaStore';
import {
    activeAppointment,
    patientForAppointment,
    type Appointment,
    type AppointmentStatus
} from '../Agenda/agendaModel';

export function useAppointmentDetail(
    appointment: Appointment,
    onStatusChange: (appointment: Appointment) => void
) {
    const [pending, setPending] = useState<AppointmentStatus | null>(null);
    const [error, setError] = useState('');
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30000);
        return () => window.clearInterval(timer);
    }, []);
    const apply = () => {
        if (!pending) return;
        const result = useAgendaStore
            .getState()
            .changeStatus(appointment.id, pending);
        setPending(null);
        if (result.ok) {
            setError('');
            onStatusChange(result.appointment);
        } else setError(result.message);
    };
    return {
        patient: patientForAppointment(appointment),
        editable: activeAppointment(appointment),
        canMarkAttendance: Date.parse(appointment.startsAt) <= now,
        pending,
        error,
        requestStatus: setPending,
        cancelStatus: () => setPending(null),
        apply
    };
}
