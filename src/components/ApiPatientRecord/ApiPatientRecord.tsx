import { Link, useParams } from 'react-router-dom';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import ConsultationDialog from '../ConsultationDialog';
import { displayInstant } from '../../api/clinical';
import { ApiError, errorMessage } from '../../api/errors';
import { recordTabs, useApiPatientRecord } from './useApiPatientRecord';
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
        closeConsultation,
        timeZone,
        changePage,
        tab,
        setTab,
        tabKeyDown,
        changeSection,
        menuActions,
        createMenu,
        menus,
        latestHistory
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
                            to={`/dashboard/pacientes/${record.id}/consultas/nueva`}
                            className={styles.edit}
                        >
                            Nueva consulta
                        </Link>
                        <button
                            type="button"
                            className={styles.edit}
                            onClick={createMenu}
                        >
                            Nuevo menú diario
                        </button>
                    </div>
                )}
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
            <div className={styles.mobileNavigation}>
                <label htmlFor="record-section">Sección del expediente</label>
                <select
                    id="record-section"
                    value={tab}
                    onChange={changeSection}
                    aria-controls={`record-panel-${tab}`}
                >
                    {recordTabs.map((item) => (
                        <option
                            key={item.id}
                            value={item.id}
                        >
                            {item.label}
                        </option>
                    ))}
                </select>
            </div>
            <div
                className={styles.tabs}
                role="tablist"
                aria-label="Secciones del expediente"
            >
                {recordTabs.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        id={`record-tab-${item.id}`}
                        aria-controls={`record-panel-${item.id}`}
                        aria-selected={tab === item.id}
                        tabIndex={tab === item.id ? 0 : -1}
                        onClick={() => setTab(item.id)}
                        onKeyDown={tabKeyDown}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            <section
                className={styles.panel}
                role="tabpanel"
                id="record-panel-summary"
                aria-labelledby="record-tab-summary"
                hidden={tab !== 'summary'}
                tabIndex={0}
            >
                <h2>Resumen del expediente</h2>
                <dl className={styles.overview}>
                    <div>
                        <dt>Fecha de nacimiento</dt>
                        <dd>{formatDateOnly(record.birthDate)}</dd>
                    </div>
                    <div>
                        <dt>Contacto</dt>
                        <dd>
                            {record.phone || record.email || 'No registrado'}
                        </dd>
                    </div>
                    <div>
                        <dt>Consultas guardadas</dt>
                        <dd>
                            {latestHistory.isError
                                ? 'No disponible'
                                : (latestHistory.data?.meta.total ??
                                  'Cargando…')}
                        </dd>
                    </div>
                    <div>
                        <dt>Menús asignados</dt>
                        <dd>
                            {menus.isError
                                ? 'No disponible'
                                : (menus.data?.meta.total ?? 'Cargando…')}
                        </dd>
                    </div>
                </dl>
                <div className={styles.summaryGrid}>
                    <section
                        className={styles.card}
                        aria-label="Última consulta"
                    >
                        <h3>Última consulta</h3>
                        {latestHistory.isPending ? (
                            <p role="status">Cargando última consulta…</p>
                        ) : latestHistory.isError ? (
                            <ApiNotice
                                error
                                title="No pudimos cargar la última consulta"
                                message={errorMessage(latestHistory.error)}
                                onRetry={() => {
                                    void latestHistory.refetch();
                                }}
                            />
                        ) : latestHistory.data.data[0] ? (
                            <>
                                <p>
                                    {displayInstant(
                                        latestHistory.data.data[0].occurredAt,
                                        timeZone
                                    )}
                                </p>
                                <p>{latestHistory.data.data[0].reason}</p>
                                <button
                                    type="button"
                                    className={styles.secondary}
                                    aria-haspopup="dialog"
                                    onClick={() =>
                                        selectConsultation(
                                            latestHistory.data.data[0].id
                                        )
                                    }
                                >
                                    Ver última consulta
                                </button>
                            </>
                        ) : (
                            <p>Aún no hay consultas guardadas.</p>
                        )}
                        <button
                            type="button"
                            className={styles.secondary}
                            onClick={() => setTab('consultations')}
                        >
                            Ver historial de consultas
                        </button>
                    </section>
                    <section
                        className={styles.card}
                        aria-label="Menú más reciente"
                    >
                        <h3>Menú más reciente</h3>
                        {menus.isPending ? (
                            <p role="status">Cargando último menú…</p>
                        ) : menus.isError ? (
                            <ApiNotice
                                error
                                title="No pudimos cargar el último menú"
                                message={errorMessage(menus.error)}
                                onRetry={() => {
                                    void menus.refetch();
                                }}
                            />
                        ) : menus.data.data[0] ? (
                            <>
                                <p>
                                    {formatDateOnly(menus.data.data[0].date)} ·
                                    Revisión {menus.data.data[0].revision}
                                </p>
                            </>
                        ) : (
                            <p>Aún no hay menús asignados.</p>
                        )}
                        <button
                            type="button"
                            className={styles.secondary}
                            onClick={() => setTab('menus')}
                        >
                            Ver menús del paciente
                        </button>
                    </section>
                </div>
            </section>
            <section
                className={styles.panel}
                role="tabpanel"
                id="record-panel-personal"
                aria-labelledby="record-tab-personal"
                hidden={tab !== 'personal'}
                tabIndex={0}
            >
                <h2 className={styles.personalHeading}>
                    Datos personales y contacto
                </h2>
                {!record.archivedAt && (
                    <Link
                        to={`/dashboard/pacientes/${record.id}/editar`}
                        className={styles.secondary}
                    >
                        Editar paciente
                    </Link>
                )}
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
                        <dd>
                            {identityLabel('nationality', record.nationality)}
                        </dd>
                    </div>
                </dl>
                <p className={styles.note}>
                    Editar paciente actualiza sus datos personales y de
                    contacto. Las consultas conservan su información histórica y
                    requieren revisión profesional.
                </p>
                <details className={styles.technical}>
                    <summary>Detalles del expediente</summary>
                    <p>Identificador del paciente</p>
                    <span>{record.id}</span>
                </details>
                <ApiPatientArchive
                    key={`archive-${record.id}`}
                    patient={record}
                />
            </section>
            <section
                className={styles.panel}
                role="tabpanel"
                id="record-panel-menus"
                aria-labelledby="record-tab-menus"
                hidden={tab !== 'menus'}
                tabIndex={0}
            >
                <ApiMenus
                    key={record.id}
                    patient={record}
                    actionsRef={menuActions}
                    hideCreateAction
                />
            </section>
            <section
                className={styles.panel}
                role="tabpanel"
                id="record-panel-consultations"
                aria-labelledby="record-tab-consultations"
                hidden={tab !== 'consultations'}
                tabIndex={0}
            >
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
                                            aria-haspopup="dialog"
                                            aria-expanded={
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
            </section>
            {selected && (
                <ConsultationDialog
                    key={selected}
                    id={selected}
                    onClose={closeConsultation}
                />
            )}
        </section>
    );
}
