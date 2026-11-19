import { Form } from 'informed';
import { formatTimeZone } from '../../utils/dateTime';
import Pagination from '../Pagination';
import type { ApiAppointment, AppointmentInput } from '../../api/appointments';
import { errorMessage } from '../../api/errors';
import ApiNotice from '../ApiNotice';
import QueryShimmer from '../QueryShimmer';
import Input from '../Input';
import Textarea from '../Textarea';
import { useApiAppointmentForm } from './useApiAppointmentForm';
import styles from './ApiAppointmentForm.module.css';
export default function ApiAppointmentForm({
    saved,
    slot,
    timeZone,
    onReview,
    locked
}: {
    saved?: ApiAppointment;
    slot?: { start: Date; end: Date };
    timeZone: string;
    onReview: (input: AppointmentInput) => void;
    locked: boolean;
}) {
    const s = useApiAppointmentForm(saved, slot, timeZone, onReview);
    return (
        <section
            className={styles.root}
            aria-label="Captura de cita API"
        >
            <h2>{saved ? 'Reprogramar cita' : 'Nueva cita'}</h2>
            <p>
                Zona del navegador: {formatTimeZone(timeZone)}. Los cruces se
                comprueban en servidor contra todas las citas activas, no solo
                las visibles. No se envían avisos. Salir de la captura o
                recargar descarta los cambios sin guardar.
            </p>
            <fieldset disabled={locked}>
                {saved ? (
                    <p>
                        Paciente: {saved.patient.fullName}. Reprogramar no
                        cambia de paciente.
                    </p>
                ) : (
                    <section aria-label="Seleccionar paciente activo">
                        <label>
                            Buscar paciente activo
                            <input
                                type="search"
                                value={s.search}
                                maxLength={150}
                                onChange={(e) => s.setSearch(e.target.value)}
                            />
                        </label>
                        {s.patients.isPending ? (
                            <QueryShimmer
                                kind="history"
                                label="Buscando pacientes…"
                            />
                        ) : s.patients.isError ? (
                            <ApiNotice
                                error
                                title="No pudimos cargar pacientes"
                                message={errorMessage(s.patients.error)}
                                onRetry={() => {
                                    void s.patients.refetch();
                                }}
                            />
                        ) : (
                            <>
                                {!s.patients.data.data.length && (
                                    <p>
                                        No hay pacientes activos en esta página.
                                    </p>
                                )}
                                <ul>
                                    {s.patients.data.data.map((row) => (
                                        <li key={row.id}>
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    s.patient?.id === row.id
                                                }
                                                onClick={() =>
                                                    s.choosePatient(row)
                                                }
                                            >
                                                {row.fullName} · {row.id}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <Pagination
                                    page={s.page}
                                    pageCount={Math.max(
                                        1,
                                        Math.ceil(
                                            s.patients.data.meta.total / 5
                                        )
                                    )}
                                    total={s.patients.data.meta.total}
                                    first={
                                        s.patients.data.data.length
                                            ? (s.page - 1) * 5 + 1
                                            : 0
                                    }
                                    last={Math.min(
                                        s.page * 5,
                                        s.patients.data.meta.total
                                    )}
                                    itemLabel="pacientes activos"
                                    ariaLabel="Páginas de pacientes"
                                    previousLabel="Pacientes anteriores"
                                    nextLabel="Pacientes siguientes"
                                    busy={
                                        s.patients.isFetching ||
                                        s.searching ||
                                        locked
                                    }
                                    onPageChange={s.setPage}
                                />
                            </>
                        )}
                        {s.patient && (
                            <p role="status">
                                Paciente seleccionado: {s.patient.fullName} ·{' '}
                                {s.patient.id}
                            </p>
                        )}
                    </section>
                )}
                <Form
                    initialValues={{ ...s.initial.values }}
                    onSubmit={s.submit}
                    validateFields={s.validate}
                    noValidate
                    focusOnInvalid
                >
                    <Input
                        identifier="startsAt"
                        label="Fecha y hora de la cita"
                        type="datetime-local"
                    />
                    <Input
                        identifier="duration"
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
                    {s.error && <p role="alert">{s.error}</p>}
                    <button type="submit">Revisar cita antes de guardar</button>
                </Form>
            </fieldset>
        </section>
    );
}
