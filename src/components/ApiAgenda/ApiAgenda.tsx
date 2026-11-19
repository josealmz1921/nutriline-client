import { lazy, Suspense } from 'react';
import {
    agendaDate,
    agendaDateLabel,
    agendaTime,
    appointmentStatuses,
    statusLabel
} from '../Agenda/agendaModel';
import ApiNotice from '../ApiNotice';
import QueryShimmer from '../QueryShimmer';
import { errorMessage } from '../../api/errors';
import ApiAppointmentDialog from '../ApiAppointmentDialog';
import { useApiAgenda } from './useApiAgenda';
import { formatTimeZone } from '../../utils/dateTime';
import styles from './ApiAgenda.module.css';
const AgendaCalendar = lazy(() => import('../AgendaCalendar'));
export default function ApiAgenda() {
    const { headingRef, ...s } = useApiAgenda();
    return (
        <section className={styles.root}>
            <header>
                <h1
                    ref={headingRef}
                    tabIndex={-1}
                >
                    Agenda
                </h1>
                <button
                    type="button"
                    onClick={s.openNew}
                >
                    Nueva cita
                </button>
            </header>
            <p>
                Organiza tus citas y consulta su estado. Registrar asistencia no
                crea una consulta clínica. No se envían recordatorios ni
                notificaciones.
            </p>
            <p>
                Zona de captura y visualización del navegador:{' '}
                <strong title={s.timeZone}>{formatTimeZone(s.timeZone)}</strong>
                . Se conserva también la zona original de cada cita.
            </p>
            {s.notice && <p role="status">{s.notice}</p>}
            <div className={styles.filters}>
                <label>
                    Buscar paciente o motivo
                    <input
                        type="search"
                        value={s.search}
                        maxLength={150}
                        onChange={(e) => s.setSearch(e.target.value)}
                    />
                </label>
                <label>
                    Estado de las citas
                    <select
                        value={s.status}
                        onChange={(e) => s.setStatus(e.target.value)}
                    >
                        <option value="">Todos los estados</option>
                        {appointmentStatuses.map((item) => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <nav
                className={styles.toolbar}
                aria-label="Periodo de agenda"
            >
                <button
                    onClick={s.previous}
                    aria-label="Periodo anterior"
                >
                    Anterior
                </button>
                <button onClick={s.today}>Hoy</button>
                <button
                    onClick={s.next}
                    aria-label="Periodo siguiente"
                >
                    Siguiente
                </button>
                <h2 aria-live="polite">{s.dateLabel}</h2>
            </nav>
            <div className={styles.toolbar}>
                <label>
                    Ir a fecha
                    <input
                        type="date"
                        value={agendaDate(s.date)}
                        onChange={(e) => s.changeDate(e.target.value)}
                    />
                </label>
                <div
                    role="group"
                    aria-label="Vistas de la agenda"
                >
                    {(['month', 'week', 'day', 'list'] as const).map(
                        (view, i) => (
                            <button
                                key={view}
                                type="button"
                                aria-pressed={s.view === view}
                                onClick={() => s.setView(view)}
                            >
                                {['Mes', 'Semana', 'Día', 'Listado'][i]}
                            </button>
                        )
                    )}
                </div>
                <button
                    type="button"
                    disabled={s.query.isFetching}
                    onClick={() => {
                        void s.query.refetch();
                    }}
                >
                    Actualizar agenda
                </button>
            </div>
            {s.query.isPending ? (
                <QueryShimmer
                    kind="history"
                    label="Preparando tus citas…"
                />
            ) : s.query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar la agenda completa"
                    message={errorMessage(s.query.error)}
                    onRetry={() => {
                        void s.query.refetch();
                    }}
                />
            ) : (
                <>
                    {s.query.isFetching && (
                        <p role="status">Actualizando citas…</p>
                    )}
                    {s.view === 'list' ? (
                        <ul className={styles.list}>
                            {!s.query.data.length && (
                                <li>
                                    No hay citas en este periodo con los filtros
                                    seleccionados.
                                </li>
                            )}
                            {s.query.data.map((row) => (
                                <li key={row.id}>
                                    <button
                                        type="button"
                                        onClick={() => s.openAppointment(row)}
                                    >
                                        <strong>{row.patient.fullName}</strong>
                                        <span>
                                            {agendaDateLabel(row.startsAt)} ·{' '}
                                            {agendaTime(row.startsAt)} –{' '}
                                            {agendaTime(row.endsAt)}
                                        </span>
                                        <span>
                                            {row.reason} ·{' '}
                                            {statusLabel(row.status)}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Suspense
                            fallback={
                                <QueryShimmer
                                    kind="history"
                                    label="Preparando calendario…"
                                />
                            }
                        >
                            <AgendaCalendar
                                events={s.events}
                                date={s.date}
                                view={s.view}
                                onNavigate={s.setDate}
                                onView={s.changeView}
                                onSelectEvent={s.openEvent}
                                onKeyPressEvent={s.openEventByKey}
                                onSelectSlot={s.selectSlot}
                            />
                        </Suspense>
                    )}
                </>
            )}
            <ul
                className={styles.legend}
                aria-label="Estados de las citas"
            >
                {appointmentStatuses.map((item) => (
                    <li key={item.value}>{item.label}</li>
                ))}
            </ul>
            {s.dialog && (
                <ApiAppointmentDialog
                    key={s.dialog.id || 'new'}
                    id={s.dialog.id}
                    slot={s.dialog.slot}
                    timeZone={s.timeZone}
                    onApplied={s.applied}
                    onClose={s.close}
                />
            )}
        </section>
    );
}
