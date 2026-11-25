import { Form } from 'informed';
import { Link } from 'react-router-dom';
import {
    LuArchive,
    LuClipboardList,
    LuClipboardPlus,
    LuSearch,
    LuUsers
} from 'react-icons/lu';
import Input from '../Input';
import Select from '../Select';
import Dialog from '../Dialog';
import SummaryCard from '../SummaryCard';
import ConsultationDirectory from '../ConsultationDirectory';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import { errorMessage } from '../../api/errors';
import { initialFilters, useApiConsultations } from './useApiConsultations';
import styles from './ApiConsultations.module.css';
import Pagination from '../Pagination';
import ConsultationDialog from '../ConsultationDialog';

const statusOptions = [
    { value: 'all', label: 'Todos los pacientes' },
    { value: 'active', label: 'Pacientes activos' },
    { value: 'archived', label: 'Pacientes archivados' }
];
const orderOptions = [
    { value: 'recent', label: 'Más recientes' },
    { value: 'oldest', label: 'Más antiguas' },
    { value: 'patient', label: 'Paciente A–Z' }
];
const inputClasses = {
    input: styles.input,
    root: styles.field,
    label: styles.label,
    hasBefore: styles.hasBefore
};
const selectClasses = { input: styles.selectInput, standard: styles.label };

export default function ApiConsultations() {
    const { headingRef, formApi, ...state } = useApiConsultations();
    const { query, patients, filters } = state;
    const waiting = state.searching || state.invalidRange;
    return (
        <>
            <header className={styles.heading}>
                <div>
                    <p>HISTORIAL CLÍNICO</p>
                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                    >
                        Consultas
                    </h1>
                    <span>
                        Revisa las consultas de tus pacientes activos y
                        archivados.
                    </span>
                </div>
                <button
                    type="button"
                    className={styles.primary}
                    onClick={state.showPatientChoice}
                >
                    <LuClipboardPlus aria-hidden="true" /> Nueva consulta
                </button>
            </header>
            <p className={styles.note}>
                El listado muestra el nombre y estado actuales del paciente.
                Cada consulta conserva la información registrada en su momento.
                Las citas y los menús se consultan por separado.
            </p>
            {!waiting && query.data && !query.isError && (
                <dl
                    className={styles.metrics}
                    aria-label="Resumen del historial filtrado"
                >
                    <SummaryCard
                        icon={<LuClipboardList />}
                        label="Consultas encontradas"
                        value={state.total}
                        description="Total con los filtros actuales, no solo esta página"
                    />
                    <SummaryCard
                        icon={<LuUsers />}
                        label="Pacientes con consultas"
                        value={query.data.summary.patients}
                        description="Pacientes distintos en los resultados filtrados"
                    />
                    <SummaryCard
                        icon={<LuArchive />}
                        label="De pacientes archivados"
                        value={query.data.summary.archivedConsultations}
                        description="Consultas conservadas en los resultados filtrados"
                    />
                </dl>
            )}
            <Form
                formApiRef={formApi}
                initialValues={{ ...initialFilters }}
                onValueChange={state.handleFormChange}
                className={styles.controls}
            >
                <div className={styles.toolbar}>
                    <Input
                        identifier="search"
                        type="search"
                        label="Buscar consultas"
                        maxLength={150}
                        placeholder="Nombre, motivo o identificador…"
                        before={<LuSearch aria-hidden="true" />}
                        classes={inputClasses}
                    />
                    <Select
                        name="order"
                        label="Ordenar por"
                        options={orderOptions}
                        classes={selectClasses}
                    />
                </div>
                <div className={styles.filters}>
                    <Select
                        name="status"
                        label="Estado del paciente"
                        options={statusOptions}
                        classes={selectClasses}
                    />
                    <Input
                        identifier="fromDate"
                        type="date"
                        label="Desde"
                        min="1000-01-01"
                        max="9999-12-31"
                        classes={inputClasses}
                    />
                    <Input
                        identifier="toDate"
                        type="date"
                        label="Hasta"
                        min="1000-01-01"
                        max="9999-12-31"
                        classes={inputClasses}
                    />
                    <button
                        type="button"
                        className={styles.reset}
                        onClick={state.resetFilters}
                    >
                        Restablecer filtros
                    </button>
                </div>
                <p className={styles.timezone}>
                    Fechas y horarios: Ciudad de México. Desde y Hasta incluyen
                    días completos. El estado corresponde al paciente.
                </p>
            </Form>
            <section
                className={styles.results}
                aria-label="Resultados de consultas"
                aria-busy={query.isFetching || state.searching}
            >
                <h2>Historial de consultas</h2>
                {state.invalidRange ? (
                    <p role="alert">
                        La fecha Desde no puede ser posterior a Hasta.
                    </p>
                ) : state.searching || query.isPending ? (
                    <QueryShimmer
                        kind="history"
                        label={
                            state.searching
                                ? 'Buscando consultas…'
                                : 'Cargando consultas…'
                        }
                    />
                ) : query.isError ? (
                    <ApiNotice
                        error
                        title="No pudimos cargar las consultas"
                        message={errorMessage(query.error)}
                        onRetry={() => {
                            void query.refetch();
                        }}
                    />
                ) : (
                    <>
                        {query.isFetching && (
                            <p role="status">Actualizando consultas…</p>
                        )}
                        {state.entries.length ? (
                            <ConsultationDirectory
                                entries={state.entries}
                                onSelect={state.selectConsultation}
                            />
                        ) : (
                            <p role="status">
                                {state.total
                                    ? 'No hay consultas en esta página. Vuelve a la página anterior.'
                                    : filters.search ||
                                        filters.status !== 'all' ||
                                        filters.fromDate ||
                                        filters.toDate
                                      ? 'No encontramos consultas con estos filtros.'
                                      : 'Aún no hay consultas guardadas.'}
                            </p>
                        )}
                        <Pagination
                            page={state.page}
                            pageCount={state.pageCount}
                            total={state.total}
                            first={state.first}
                            last={state.last}
                            itemLabel="consultas"
                            ariaLabel="Paginación del historial general"
                            busy={query.isFetching || waiting}
                            onPageChange={state.setPage}
                        />
                    </>
                )}
            </section>
            {state.selectedConsultation && (
                <ConsultationDialog
                    id={state.selectedConsultation}
                    onClose={state.closeConsultation}
                />
            )}
            {state.choosingPatient && (
                <Dialog
                    isOpen
                    onClose={state.closePatientChoice}
                    ariaLabel="Elegir paciente para nueva consulta"
                >
                    <div className={styles.patientChoice}>
                        <h2>¿A quién acompañamos hoy?</h2>
                        <p>
                            Busca un paciente activo para abrir una nueva
                            consulta. Elegirlo no crea ni guarda registros.
                        </p>
                        <Form
                            initialValues={{ patientSearch: '' }}
                            onValueChange={state.patientSearchChanged}
                        >
                            <Input
                                identifier="patientSearch"
                                label="Buscar paciente activo"
                                type="search"
                                maxLength={150}
                                classes={inputClasses}
                            />
                        </Form>
                        {state.patientsSearching || patients.isPending ? (
                            <QueryShimmer
                                kind="history"
                                label="Buscando pacientes…"
                            />
                        ) : patients.isError ? (
                            <ApiNotice
                                error
                                title="No pudimos cargar los pacientes"
                                message={errorMessage(patients.error)}
                                onRetry={() => {
                                    void patients.refetch();
                                }}
                            />
                        ) : (
                            <>
                                {patients.isFetching && (
                                    <p role="status">Actualizando pacientes…</p>
                                )}
                                {!patients.data.data.length && (
                                    <p role="status">
                                        No hay pacientes activos con esta
                                        búsqueda.
                                    </p>
                                )}
                                <ul>
                                    {patients.data.data.map((patient) => (
                                        <li key={patient.id}>
                                            <button
                                                type="button"
                                                className={styles.patient}
                                                disabled={patients.isFetching}
                                                onClick={() =>
                                                    state.selectPatient(
                                                        patient.id
                                                    )
                                                }
                                            >
                                                {patient.fullName}
                                                <span>{patient.id}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <Pagination
                                    page={state.patientPage}
                                    pageCount={state.patientPageCount}
                                    total={patients.data.meta.total}
                                    first={
                                        patients.data.data.length
                                            ? (state.patientPage - 1) * 5 + 1
                                            : 0
                                    }
                                    last={Math.min(
                                        state.patientPage * 5,
                                        patients.data.meta.total
                                    )}
                                    itemLabel="pacientes activos"
                                    ariaLabel="Paginación de pacientes activos"
                                    previousLabel="Pacientes anteriores"
                                    nextLabel="Pacientes siguientes"
                                    busy={
                                        patients.isFetching ||
                                        state.patientsSearching
                                    }
                                    onPageChange={state.setPatientPage}
                                />
                            </>
                        )}
                        <Link to="/dashboard/pacientes/nuevo">
                            Registrar paciente
                        </Link>
                        <button
                            type="button"
                            className={styles.reset}
                            onClick={state.closePatientChoice}
                        >
                            Cancelar
                        </button>
                    </div>
                </Dialog>
            )}
        </>
    );
}
