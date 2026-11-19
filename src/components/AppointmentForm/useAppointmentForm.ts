import { useState } from 'react';
import type { FormState } from 'informed';
import { useAgendaStore } from '../Agenda/agendaStore';
import { validateAppointment, type Appointment } from '../Agenda/agendaModel';
import { demoPatients } from '../Patients/demoPatients';

export function useAppointmentForm(
    appointmentId: string | undefined,
    onApplied: (appointment: Appointment) => void
) {
    const [error, setError] = useState('');
    const options = [
        { value: '', label: 'Selecciona un paciente activo' },
        ...demoPatients
            .filter((patient) => patient.status === 'active')
            .map((patient) => ({
                value: patient.id,
                label: `${patient.name} · ${patient.id}`
            }))
    ];
    const validate = (values: Record<string, unknown>) =>
        validateAppointment(
            values,
            useAgendaStore.getState().appointments,
            appointmentId
        );
    const submit = ({ values }: FormState) => {
        // Volver a validar contra el estado actual: el filtro visual no limita conflictos.
        const result = useAgendaStore
            .getState()
            .applyDraft(values, appointmentId);
        if (result.ok) onApplied(result.appointment);
        else setError(result.message);
    };
    return { options, validate, submit, error };
}
