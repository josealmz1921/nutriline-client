import { Form } from 'informed';
import { LuCalendarPlus } from 'react-icons/lu';
import Input from '../Input';
import Select from '../Select';
import Textarea from '../Textarea';
import type { Appointment, AppointmentDraft } from '../Agenda/agendaModel';
import { useAppointmentForm } from './useAppointmentForm';
import styles from './AppointmentForm.module.css';

export default function AppointmentForm({
    initialValues,
    appointmentId,
    timeZone,
    onApplied,
    onCancel
}: {
    initialValues: AppointmentDraft;
    appointmentId?: string;
    timeZone: string;
    onApplied: (appointment: Appointment) => void;
    onCancel: () => void;
}) {
    const { options, validate, submit, error } = useAppointmentForm(
        appointmentId,
        onApplied
    );
    return (
        <section className={styles.root}>
            <span className={styles.icon}>
                <LuCalendarPlus aria-hidden="true" />
            </span>
            <h2>{appointmentId ? 'Reprogramar cita' : 'Nueva cita'}</h2>
            <p>
                Solo demostración · Datos ficticios. No se guarda ni se envían
                notificaciones.
            </p>
            <p>
                Zona horaria: <strong>{timeZone}</strong>. Se comprueban cruces
                con todas las citas programadas y confirmadas, no solo las
                visibles.
            </p>
            <Form
                initialValues={{ ...initialValues }}
                onSubmit={submit}
                validateFields={validate}
                noValidate
                focusOnInvalid
                className={styles.form}
            >
                <Select
                    name="patientId"
                    id="appointment-patient"
                    label="Paciente de la cita"
                    options={options}
                />
                <Input
                    identifier="startsAt"
                    id="appointment-start"
                    label="Fecha y hora de la cita"
                    type="datetime-local"
                />
                <Input
                    identifier="duration"
                    id="appointment-duration"
                    label="Duración de la cita (minutos)"
                    inputMode="numeric"
                    maxLength={3}
                />
                <Textarea
                    identifier="reason"
                    label="Motivo de la cita"
                    maxLength={500}
                />
                <Textarea
                    identifier="notes"
                    label="Notas de la cita (opcional)"
                    maxLength={2000}
                />
                {error && (
                    <p
                        className={styles.error}
                        role="alert"
                    >
                        {error}
                    </p>
                )}
                <button
                    className={styles.primary}
                    type="submit"
                >
                    {appointmentId
                        ? 'Aplicar reprogramación de demostración'
                        : 'Añadir cita de demostración'}
                </button>
                <button
                    className={styles.secondary}
                    type="button"
                    onClick={onCancel}
                >
                    Volver sin aplicar cambios
                </button>
            </Form>
        </section>
    );
}
