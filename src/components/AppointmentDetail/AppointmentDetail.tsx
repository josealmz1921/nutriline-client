import { Link } from 'react-router-dom';
import { LuCalendarDays, LuClipboardList, LuPencil } from 'react-icons/lu';
import {
    agendaDateLabel,
    agendaTime,
    statusLabel,
    type Appointment
} from '../Agenda/agendaModel';
import { useAppointmentDetail } from './useAppointmentDetail';
import styles from './AppointmentDetail.module.css';

export default function AppointmentDetail({
    appointment,
    timeZone,
    onEdit,
    onStatusChange,
    onClose
}: {
    appointment: Appointment;
    timeZone: string;
    onEdit: () => void;
    onStatusChange: (appointment: Appointment) => void;
    onClose: () => void;
}) {
    const {
        patient,
        editable,
        canMarkAttendance,
        pending,
        error,
        requestStatus,
        cancelStatus,
        apply
    } = useAppointmentDetail(appointment, onStatusChange);
    return (
        <section className={styles.root}>
            <span className={styles.icon}>
                <LuCalendarDays aria-hidden="true" />
            </span>
            <h2>Detalle de cita</h2>
            <p className={styles.warning}>
                Cita ficticia · Sin guardar. La asistencia y la consulta clínica
                son registros distintos.
            </p>
            <h3>{patient?.name || appointment.patientId}</h3>
            <span className={styles.status}>
                {statusLabel(appointment.status)}
            </span>
            <dl>
                <div>
                    <dt>Fecha</dt>
                    <dd>{agendaDateLabel(appointment.startsAt)}</dd>
                </div>
                <div>
                    <dt>Horario</dt>
                    <dd>
                        {agendaTime(appointment.startsAt)} –{' '}
                        {agendaTime(appointment.endsAt)} · {timeZone}
                    </dd>
                </div>
                <div>
                    <dt>Duración</dt>
                    <dd>
                        {(Date.parse(appointment.endsAt) -
                            Date.parse(appointment.startsAt)) /
                            60000}{' '}
                        minutos
                    </dd>
                </div>
                <div>
                    <dt>Motivo</dt>
                    <dd>{appointment.reason}</dd>
                </div>
                <div>
                    <dt>Notas</dt>
                    <dd>{appointment.notes || 'Sin notas registradas.'}</dd>
                </div>
            </dl>
            {error && (
                <p
                    className={styles.error}
                    role="alert"
                >
                    {error}
                </p>
            )}
            {pending ? (
                <div
                    className={styles.confirm}
                    role="group"
                    aria-label="Confirmar cambio de cita"
                >
                    <p>
                        ¿Cambiar esta cita a «{statusLabel(pending)}» solo en la
                        demostración? No se envían avisos ni se registra una
                        consulta. Los estados de asistencia y cancelación
                        cierran la edición de esta cita.
                    </p>
                    <button
                        type="button"
                        onClick={apply}
                    >
                        Confirmar cambio de estado
                    </button>
                    <button
                        type="button"
                        onClick={cancelStatus}
                    >
                        Conservar estado actual
                    </button>
                </div>
            ) : (
                editable && (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            onClick={onEdit}
                        >
                            <LuPencil aria-hidden="true" /> Reprogramar cita
                        </button>
                        {appointment.status === 'scheduled' && (
                            <button
                                type="button"
                                onClick={() => requestStatus('confirmed')}
                            >
                                Confirmar cita
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => requestStatus('cancelled')}
                        >
                            Cancelar cita
                        </button>
                        <button
                            type="button"
                            disabled={!canMarkAttendance}
                            onClick={() => requestStatus('attended')}
                        >
                            Marcar asistencia
                        </button>
                        <button
                            type="button"
                            disabled={!canMarkAttendance}
                            onClick={() => requestStatus('noShow')}
                        >
                            Marcar inasistencia
                        </button>
                        {!canMarkAttendance && (
                            <p>
                                La asistencia puede marcarse a partir del inicio
                                de la cita; no se actualiza automáticamente.
                            </p>
                        )}
                    </div>
                )
            )}
            <div className={styles.links}>
                {patient && (
                    <Link to={`/dashboard/pacientes/${patient.id}`}>
                        Ver expediente del paciente
                    </Link>
                )}
                {editable && patient?.status === 'active' && (
                    <>
                        <Link
                            to={`/dashboard/pacientes/${patient.id}/consultas/nueva`}
                        >
                            <LuClipboardList aria-hidden="true" /> Preparar
                            consulta
                        </Link>
                        <p>
                            Abrir la consulta no cambia la cita, no marca
                            asistencia ni copia mediciones anteriores.
                        </p>
                    </>
                )}
            </div>
            <button
                className={styles.back}
                type="button"
                onClick={onClose}
            >
                Volver a la agenda
            </button>
        </section>
    );
}
