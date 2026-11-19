import { Link } from 'react-router-dom';
import {
    LuUsers,
    LuClipboardList,
    LuCalendarDays,
    LuSprout
} from 'react-icons/lu';
import ApiNotice from '../ApiNotice';
import FullPageLoader from '../FullPageLoader';
import SummaryCard from '../SummaryCard';
import { errorMessage } from '../../api/errors';
import { useApiWorkspaceHome } from './useApiWorkspaceHome';
import styles from './ApiWorkspaceHome.module.css';

export default function ApiWorkspaceHome() {
    const { query, name, refresh, formatDate, timeZone } =
        useApiWorkspaceHome();
    if (query.isPending)
        return (
            <FullPageLoader message="Preparando el resumen de tu espacio nutricional…" />
        );
    if (query.isError || !query.data)
        return (
            <ApiNotice
                error
                title="No se pudo cargar el inicio"
                message={errorMessage(query.error)}
                onRetry={refresh}
            />
        );
    const { totals, recentConsultations, upcomingAppointments, asOf } =
        query.data;
    return (
        <div className={styles.root}>
            <header className={styles.heading}>
                <LuSprout aria-hidden="true" />
                <h1>Inicio</h1>
                <h2>Hola, {name}</h2>
                <p>
                    Datos de tu espacio clínico · Actualizado{' '}
                    <time dateTime={asOf}>{formatDate(asOf)}</time>.
                </p>
                <button
                    type="button"
                    onClick={refresh}
                    disabled={query.isFetching}
                >
                    {query.isFetching ? 'Actualizando…' : 'Actualizar resumen'}
                </button>
            </header>
            <nav
                className={styles.actions}
                aria-label="Acceso inmediato"
            >
                <Link to="/dashboard/pacientes/nuevo">Registrar paciente</Link>
                <Link to="/dashboard/pacientes">Buscar paciente</Link>
                <Link to="/dashboard/agenda">Abrir agenda</Link>
            </nav>
            <dl className={styles.metrics}>
                <SummaryCard
                    icon={<LuUsers />}
                    label="Pacientes activos"
                    value={totals.activePatients}
                    description={`${totals.archivedPatients} archivados · ${totals.activePatients + totals.archivedPatients} en total`}
                />
                <SummaryCard
                    icon={<LuClipboardList />}
                    label="Consultas registradas"
                    value={totals.consultations}
                    description="Todas las consultas guardadas, incluidos pacientes archivados. No incluye citas."
                />
                <SummaryCard
                    icon={<LuUsers />}
                    label="Sin primera consulta"
                    value={totals.withoutConsultations}
                    description="Pacientes activos sin consultas guardadas"
                />
                <SummaryCard
                    icon={<LuCalendarDays />}
                    label="Próximas citas"
                    value={totals.upcomingAppointments}
                    description="Futuras programadas o confirmadas, sin límite de periodo"
                />
            </dl>
            <p className={styles.note}>
                Horarios en {timeZone}. Los totales son históricos; las listas
                muestran como máximo cinco registros. Las citas no crean
                consultas.
            </p>
            <div className={styles.sections}>
                <section className={styles.panel}>
                    <h2>Actividad reciente</h2>
                    <p>
                        Últimas {recentConsultations.length} de{' '}
                        {totals.consultations} consultas, por fecha de registro.
                        Los nombres corresponden al directorio actual.
                    </p>
                    {recentConsultations.length ? (
                        <ul>
                            {recentConsultations.map((row) => (
                                <li key={row.id}>
                                    <Link to={`/dashboard/consultas/${row.id}`}>
                                        {row.patient.fullName}
                                        {row.patient.archivedAt
                                            ? ' · Archivado'
                                            : ''}
                                    </Link>
                                    <p>{row.reason}</p>
                                    <span>
                                        Consulta:{' '}
                                        <time dateTime={row.occurredAt}>
                                            {formatDate(row.occurredAt)}
                                        </time>
                                    </span>
                                    <span>
                                        Registrada:{' '}
                                        <time dateTime={row.createdAt}>
                                            {formatDate(row.createdAt)}
                                        </time>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p>Aún no hay consultas registradas.</p>
                    )}
                </section>
                <section className={styles.panel}>
                    <h2>Próximas citas</h2>
                    <p>
                        Primeras {upcomingAppointments.length} de{' '}
                        {totals.upcomingAppointments} citas futuras. Incluye
                        pacientes archivados para no ocultar compromisos
                        pendientes.
                    </p>
                    {upcomingAppointments.length ? (
                        <ul>
                            {upcomingAppointments.map((row) => (
                                <li key={row.id}>
                                    <Link
                                        to={`/dashboard/pacientes/${row.patientId}`}
                                    >
                                        {row.patient.fullName}
                                        {row.patient.archivedAt
                                            ? ' · Archivado'
                                            : ''}
                                    </Link>
                                    <p>{row.reason}</p>
                                    <span>
                                        <time dateTime={row.startsAt}>
                                            {formatDate(row.startsAt)}
                                        </time>{' '}
                                        –{' '}
                                        <time dateTime={row.endsAt}>
                                            {formatDate(row.endsAt)}
                                        </time>
                                    </span>
                                    <span>
                                        {row.status === 'confirmed'
                                            ? 'Confirmada'
                                            : 'Programada'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p>No hay citas futuras programadas o confirmadas.</p>
                    )}
                    <Link to="/dashboard/agenda">Ver agenda completa</Link>
                </section>
            </div>
        </div>
    );
}
