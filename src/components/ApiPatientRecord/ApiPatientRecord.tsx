import { Link, useParams } from 'react-router-dom';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import ApiConsultationDetail from '../ApiConsultationDetail';
import { displayInstant } from '../../api/clinical';
import { ApiError, errorMessage } from '../../api/errors';
import { useApiPatientRecord } from './useApiPatientRecord';
import styles from './ApiPatientRecord.module.css';
import { identityLabel } from '../ApiPatientForm/patientIdentity';
import ApiMenus from '../ApiMenus';
import ApiPatientArchive from '../ApiPatientArchive';
import Pagination from '../Pagination';
import { formatDateOnly, formatTimeZone } from '../../utils/dateTime';

// Cambiar el ID reinicia selección y paginación, incluso al reutilizar la ruta.
export default function ApiPatientRecord() {
    const { patientId } = useParams();
    return <Record key={patientId} />;
}
function Record() {
    const {
        patient,
        history,
        historyPage,
        selected,
        saved,
        selectConsultation,
        timeZone,
        changePage
    } = useApiPatientRecord();
    if (patient.isPending)
        return (
            <QueryShimmer
                kind="record"
                label="Cargando expediente…"
            />
        );
    if (patient.isError)
        return (
            <ApiNotice
                error
                title={
                    patient.error instanceof ApiError &&
                    patient.error.status === 404
                        ? 'Paciente no encontrado'
                        : 'No pudimos cargar el expediente'
                }
                message={errorMessage(patient.error)}
                onRetry={() => {
                    void patient.refetch();
                }}
            />
        );
    const record = patient.data;
    const total = history.data?.meta.total ?? 0;
    const pages = Math.max(1, Math.ceil(total / 5));
    return (
        <section className={styles.root}>
            <Link to="/dashboard/pacientes">Volver a pacientes</Link>
            <header>
                <p>EXPEDIENTE DEL PACIENTE</p>
                <h1>{record.fullName}</h1>
                <span className={styles.status}>
                    {record.archivedAt ? 'Archivado' : 'Activo'}
                </span>
                {!record.archivedAt && (
                    <div className={styles.actions}>
                        <Link
                            to={`/dashboard/pacientes/${record.id}/editar`}
                            className={styles.edit}
                        >
                            Editar paciente
                        </Link>
                        <Link
                            to={`/dashboard/pacientes/${record.id}/consultas/nueva`}
                            className={styles.edit}
                        >
                            Nueva consulta
                        </Link>
                    </div>
                )}
                <details className={styles.technical}>
                    <summary>Detalles del expediente</summary>
                    <p>Identificador del paciente</p>
                    <span>{record.id}</span>
                </details>
            </header>
            {saved && (
                <p
                    role="status"
                    className={styles.note}
                >
                    Datos del paciente guardados en el servidor. No se creó ni
                    se modificó una evaluación clínica.
                </p>
            )}
            {patient.isFetching && (
                <p role="status">Actualizando expediente…</p>
            )}
            <ApiPatientArchive
                key={`archive-${record.id}`}
                patient={record}
            />
            <h2 className={styles.personalHeading}>
                Datos personales y contacto
            </h2>
            <dl className={styles.personal}>
                <div>
                    <dt>Fecha de nacimiento</dt>
                    <dd>
                        <time dateTime={record.birthDate}>
                            {formatDateOnly(record.birthDate)}
                        </time>
                    </dd>
                </div>
                <div>
                    <dt>Correo electrónico</dt>
                    <dd>{record.email || 'No registrado'}</dd>
                </div>
                <div>
                    <dt>Teléfono</dt>
                    <dd>{record.phone || 'No registrado'}</dd>
                </div>
                <div>
                    <dt>Ocupación</dt>
                    <dd>{record.occupation || 'No registrada'}</dd>
                </div>
                <div>
                    <dt>Género</dt>
                    <dd>{identityLabel('gender', record.gender)}</dd>
                </div>
                <div>
                    <dt>Nacionalidad</dt>
                    <dd>{identityLabel('nationality', record.nationality)}</dd>
                </div>
            </dl>
            <p className={styles.note}>
                Editar paciente actualiza sus datos personales y de contacto.
                Las consultas conservan su información histórica y requieren
                revisión profesional.
            </p>
            <ApiMenus
                key={record.id}
                patient={record}
            />
            <section aria-label="Historial de consultas de API">
                <h2>
                    Historial de consultas{history.data ? ` · ${total}` : ''}
                </h2>
                <p className={styles.zone}>
                    Zona horaria: {formatTimeZone(timeZone)} · Más recientes
                    primero
                </p>
                {history.isPending ? (
                    <QueryShimmer
                        kind="history"
                        label="Cargando historial…"
                    />
                ) : history.isError ? (
                    <ApiNotice
                        error
                        title="No pudimos cargar el historial"
                        message={errorMessage(history.error)}
                        onRetry={() => {
                            void history.refetch();
                        }}
                    />
                ) : (
                    <>
                        {history.isFetching && (
                            <p role="status">Actualizando historial…</p>
                        )}
                        {!history.data.data.length ? (
                            <p>No hay consultas registradas en esta página.</p>
                        ) : (
                            <ol className={styles.history}>
                                {history.data.data.map((consultation) => (
                                    <li key={consultation.id}>
                                        <button
                                            type="button"
                                            title={`Consulta: ${consultation.id}`}
                                            aria-pressed={
                                                selected === consultation.id
                                            }
                                            onClick={() =>
                                                selectConsultation(
                                                    consultation.id
                                                )
                                            }
                                        >
                                            <time
                                                dateTime={
                                                    consultation.occurredAt
                                                }
                                            >
                                                {displayInstant(
                                                    consultation.occurredAt,
                                                    timeZone
                                                )}
                                            </time>
                                            <strong>
                                                {consultation.reason}
                                            </strong>
                                            <span>Ver consulta</span>
                                        </button>
                                    </li>
                                ))}
                            </ol>
                        )}
                        <Pagination
                            page={historyPage}
                            pageCount={pages}
                            total={total}
                            first={
                                history.data.data.length
                                    ? (historyPage - 1) * 5 + 1
                                    : 0
                            }
                            last={Math.min(historyPage * 5, total)}
                            itemLabel="consultas"
                            ariaLabel="Paginación del historial"
                            previousLabel="Consultas anteriores"
                            nextLabel="Consultas siguientes"
                            busy={history.isFetching}
                            onPageChange={changePage}
                        />
                    </>
                )}
                {selected && (
                    <ApiConsultationDetail
                        key={selected}
                        id={selected}
                    />
                )}
            </section>
        </section>
    );
}
