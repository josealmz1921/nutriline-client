import { Form } from 'informed';
import { Link } from 'react-router-dom';
import { LuRefreshCw } from 'react-icons/lu';
import Input from '../Input';
import PatientDirectory from '../PatientDirectory';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import { errorMessage } from '../../api/errors';
import { useApiPatients } from './useApiPatients';
import styles from './ApiPatients.module.css';
import Pagination from '../Pagination';

export default function ApiPatients() {
    const {
        query,
        patients,
        total,
        page,
        pageCount,
        archived,
        searching,
        first,
        last,
        setPage,
        selectStatus,
        searchChanged,
        refresh
    } = useApiPatients();
    return (
        <section className={styles.root}>
            <header>
                <div>
                    <p>DIRECTORIO DE PACIENTES</p>
                    <h1>Pacientes</h1>
                    <span>
                        Consulta sus datos, abre su expediente y revisa su
                        historial.
                    </span>
                </div>
                <Link
                    to="/dashboard/pacientes/nuevo"
                    className={styles.register}
                >
                    Registrar paciente
                </Link>
                <button
                    type="button"
                    disabled={query.isFetching || searching}
                    onClick={refresh}
                >
                    <LuRefreshCw aria-hidden="true" /> Actualizar
                </button>
            </header>
            <p className={styles.note}>
                Los pacientes archivados conservan su expediente y su historial.
                Puedes encontrarlos en la pestaña Archivados.
            </p>
            <Form
                initialValues={{ search: '' }}
                onValueChange={searchChanged}
                className={styles.search}
                onSubmit={() => {}}
            >
                <Input
                    identifier="search"
                    label="Buscar pacientes"
                    type="search"
                    maxLength={150}
                    placeholder="Nombre, correo o teléfono"
                />
            </Form>
            <div className={styles.toolbar}>
                <div
                    role="group"
                    aria-label="Filtrar pacientes de API"
                >
                    <button
                        type="button"
                        aria-pressed={!archived}
                        onClick={() => selectStatus(false)}
                    >
                        Activos
                    </button>
                    <button
                        type="button"
                        aria-pressed={archived}
                        onClick={() => selectStatus(true)}
                    >
                        Archivados
                    </button>
                </div>
                <p>Nombre A–Z · Orden del servidor</p>
            </div>
            {query.isPending || searching ? (
                <QueryShimmer label="Cargando directorio desde la API…" />
            ) : query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar los pacientes"
                    message={errorMessage(query.error)}
                    onRetry={refresh}
                />
            ) : (
                <>
                    {query.isFetching && (
                        <p
                            role="status"
                            className={styles.note}
                        >
                            Actualizando datos en segundo plano…
                        </p>
                    )}
                    {patients.length ? (
                        <div className={styles.directory}>
                            <PatientDirectory patients={patients} />
                        </div>
                    ) : (
                        <p
                            className={styles.empty}
                            role="status"
                        >
                            No hay pacientes en esta página con los filtros
                            seleccionados.
                        </p>
                    )}
                    <Pagination
                        page={page}
                        pageCount={pageCount}
                        total={total}
                        first={first}
                        last={last}
                        itemLabel="pacientes"
                        ariaLabel="Paginación de pacientes"
                        previousLabel="Anterior"
                        nextLabel="Siguiente"
                        busy={query.isFetching || searching}
                        onPageChange={setPage}
                    />
                </>
            )}
        </section>
    );
}
