import { Link } from 'react-router-dom';
import {
    formatInstantDate,
    formatInstantTime,
    formatLocalDateTime,
    formatTimeZone
} from '../../utils/dateTime';
import type { ApiAppointment } from '../../api/appointments';
import { displayInstant } from '../../api/clinical';
import { errorMessage } from '../../api/errors';
import { statusLabel } from '../Agenda/agendaModel';
import Dialog from '../Dialog';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import ApiAppointmentForm from '../ApiAppointmentForm';
import { useApiAppointmentDialog } from './useApiAppointmentDialog';
import styles from './ApiAppointmentDialog.module.css';
export default function ApiAppointmentDialog({
    id,
    slot,
    timeZone,
    onApplied,
    onClose
}: {
    id?: string;
    slot?: { start: Date; end: Date };
    timeZone: string;
    onApplied: (row: ApiAppointment) => void;
    onClose: () => void;
}) {
    const s = useApiAppointmentDialog(id, onApplied, onClose),
        row = s.detail.data;
    const active = row && ['scheduled', 'confirmed'].includes(row.status);
    return (
        <Dialog
            isOpen
            onClose={s.close}
            ariaLabel={id ? 'Cita guardada' : 'Nueva cita API'}
        >
            <section className={styles.root}>
                {id && s.detail.isPending ? (
                    <QueryShimmer
                        kind="history"
                        label="Cargando cita…"
                    />
                ) : id && s.detail.isError ? (
                    <ApiNotice
                        error
                        title="No pudimos cargar la cita"
                        message={errorMessage(s.detail.error)}
                        onRetry={() => {
                            void s.detail.refetch();
                        }}
                    />
                ) : (
                    <>
                        {s.editing ? (
                            <div hidden={Boolean(s.pending)}>
                                <ApiAppointmentForm
                                    saved={row}
                                    slot={slot}
                                    timeZone={timeZone}
                                    onReview={s.review}
                                    locked={s.busy || s.mode !== 'idle'}
                                />
                            </div>
                        ) : (
                            row && (
                                <section aria-label="Detalle de cita guardada">
                                    <header className={styles.heading}>
                                        <h2>Detalle de cita</h2>
                                        <h3>{row.patient.fullName}</h3>
                                        <span
                                            className={styles.status}
                                            data-status={row.status}
                                        >
                                            {statusLabel(row.status)}
                                        </span>
                                    </header>
                                    <dl className={styles.schedule}>
                                        <div>
                                            <dt>Fecha</dt>
                                            <dd>
                                                <time dateTime={row.startsAt}>
                                                    {formatInstantDate(
                                                        row.startsAt,
                                                        timeZone
                                                    )}
                                                </time>
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>
                                                Horario ·{' '}
                                                {formatTimeZone(timeZone)}
                                            </dt>
                                            <dd className={styles.hours}>
                                                {formatInstantTime(
                                                    row.startsAt,
                                                    timeZone
                                                )}
                                                –
                                                {formatInstantTime(
                                                    row.endsAt,
                                                    timeZone
                                                )}{' '}
                                                h
                                            </dd>
                                            {formatInstantDate(
                                                row.startsAt,
                                                timeZone
                                            ) !==
                                                formatInstantDate(
                                                    row.endsAt,
                                                    timeZone
                                                ) && (
                                                <dd className={styles.endDate}>
                                                    Termina el{' '}
                                                    {formatInstantDate(
                                                        row.endsAt,
                                                        timeZone
                                                    )}
                                                </dd>
                                            )}
                                        </div>
                                    </dl>
                                    <dl className={styles.description}>
                                        <div>
                                            <dt>Motivo</dt>
                                            <dd>{row.reason}</dd>
                                        </div>
                                        <div>
                                            <dt>Notas</dt>
                                            <dd>
                                                {row.notes ||
                                                    'Sin notas registradas.'}
                                            </dd>
                                        </div>
                                    </dl>
                                    <p className={styles.notice}>
                                        Registrar asistencia no crea consultas
                                        ni menús. No se envían notificaciones.
                                    </p>
                                    <details className={styles.technical}>
                                        <summary>Detalles técnicos</summary>
                                        <dl>
                                            <div>
                                                <dt>
                                                    Identificador de la cita
                                                </dt>
                                                <dd>{row.id}</dd>
                                            </div>
                                            <div>
                                                <dt>Versión</dt>
                                                <dd>{row.version}</dd>
                                            </div>
                                            <div>
                                                <dt>
                                                    Fecha y hora capturadas
                                                    originalmente
                                                </dt>
                                                <dd>
                                                    {formatLocalDateTime(
                                                        row.localStartsAt
                                                    )}{' '}
                                                    ·{' '}
                                                    {formatTimeZone(
                                                        row.timeZone
                                                    )}
                                                </dd>
                                            </div>
                                        </dl>
                                    </details>
                                    {active && !s.pending && (
                                        <div className={styles.actions}>
                                            {!row.patient.archivedAt && (
                                                <>
                                                    <button onClick={s.edit}>
                                                        Reprogramar cita
                                                    </button>
                                                    {row.status ===
                                                        'scheduled' && (
                                                        <button
                                                            disabled={
                                                                s.canMarkAttendance
                                                            }
                                                            onClick={() =>
                                                                s.requestStatus(
                                                                    'confirmed'
                                                                )
                                                            }
                                                        >
                                                            Confirmar cita
                                                        </button>
                                                    )}
                                                    <button
                                                        disabled={
                                                            !s.canMarkAttendance
                                                        }
                                                        onClick={() =>
                                                            s.requestStatus(
                                                                'attended'
                                                            )
                                                        }
                                                    >
                                                        Marcar asistencia
                                                    </button>
                                                    <button
                                                        disabled={
                                                            !s.canMarkAttendance
                                                        }
                                                        onClick={() =>
                                                            s.requestStatus(
                                                                'noShow'
                                                            )
                                                        }
                                                    >
                                                        Marcar inasistencia
                                                    </button>
                                                    {!s.canMarkAttendance && (
                                                        <p
                                                            className={
                                                                styles.notice
                                                            }
                                                        >
                                                            Puedes registrar
                                                            asistencia a partir
                                                            del inicio de la
                                                            cita. No se marca
                                                            automáticamente.
                                                        </p>
                                                    )}
                                                </>
                                            )}
                                            <button
                                                className={styles.danger}
                                                onClick={() =>
                                                    s.requestStatus('cancelled')
                                                }
                                            >
                                                Cancelar cita
                                            </button>
                                        </div>
                                    )}
                                    {row.patient.archivedAt && (
                                        <p>
                                            Paciente archivado: solo lectura o
                                            cancelación de la cita activa.
                                        </p>
                                    )}
                                    {!s.pending && (
                                        <Link
                                            className={styles.primary}
                                            to={`/dashboard/pacientes/${row.patientId}`}
                                        >
                                            Ver expediente del paciente
                                        </Link>
                                    )}
                                </section>
                            )
                        )}
                        {s.pending && (
                            <section aria-label="Revisión de cambio de cita">
                                <h2>Revisa y confirma</h2>
                                {'status' in s.pending ? (
                                    <p>
                                        Cambiar estado a «
                                        {statusLabel(s.pending.status)}».
                                        Asistencia, inasistencia y cancelación
                                        cierran la cita sin crear consulta.
                                    </p>
                                ) : (
                                    <>
                                        <p>
                                            {displayInstant(
                                                s.pending.startsAt,
                                                timeZone
                                            )}{' '}
                                            · {s.pending.durationMinutes}{' '}
                                            minutos ·{' '}
                                            {formatTimeZone(s.pending.timeZone)}
                                        </p>
                                        <p>{s.pending.reason}</p>
                                        <p>{s.pending.notes || 'Sin notas'}</p>
                                    </>
                                )}
                                <p>
                                    Se guardará esta operación en el servidor.
                                    No se enviarán notificaciones.
                                </p>
                                <button
                                    disabled={s.busy || s.mode !== 'idle'}
                                    onClick={s.back}
                                >
                                    Volver sin guardar
                                </button>
                                <button
                                    disabled={s.busy || s.mode === 'blocked'}
                                    onClick={s.save}
                                >
                                    {s.busy
                                        ? 'Guardando cita…'
                                        : s.mode === 'uncertain'
                                          ? 'Reintentar la misma operación'
                                          : 'Confirmar y guardar cita'}
                                </button>
                            </section>
                        )}
                    </>
                )}
                {s.message && <p role="alert">{s.message}</p>}
                <button
                    disabled={s.busy || s.mode === 'uncertain'}
                    onClick={s.close}
                >
                    Volver a la agenda
                </button>
            </section>
        </Dialog>
    );
}
