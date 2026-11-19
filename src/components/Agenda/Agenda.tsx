import { lazy, Suspense } from 'react';
import {
    LuCalendarDays,
    LuChevronLeft,
    LuChevronRight,
    LuFlaskConical,
    LuPlus
} from 'react-icons/lu';
import Dialog from '../Dialog';
import AppointmentForm from '../AppointmentForm';
import AppointmentDetail from '../AppointmentDetail';
import {
    agendaDate,
    agendaDateLabel,
    agendaTime,
    appointmentStatuses,
    patientForAppointment,
    statusLabel,
    type AgendaView
} from './agendaModel';
import { useAgenda } from './useAgenda';
import styles from './Agenda.module.css';

const AgendaCalendar = lazy(() => import('../AgendaCalendar'));
const views: { id: AgendaView; label: string }[] = [
    { id: 'month', label: 'Mes' },
    { id: 'week', label: 'Semana' },
    { id: 'day', label: 'Día' },
    { id: 'list', label: 'Listado' }
];

export default function Agenda() {
    const {
        headingRef,
        date,
        dateLabel,
        view,
        query,
        status,
        events,
        list,
        selected,
        editor,
        feedback,
        timeZone,
        setView,
        setDate,
        changeCalendarView,
        previous,
        next,
        today,
        changeQuery,
        changeStatus,
        changeDate,
        openNew,
        selectSlot,
        openAppointment,
        openEvent,
        openEventByKey,
        closeDialog,
        editAppointment,
        applied,
        updatedStatus
    } = useAgenda();
    return (
        <>
            <header className={styles.heading}>
                <div>
                    <p>TIEMPO PARA ACOMPAÑAR</p>
                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                    >
                        Agenda
                    </h1>
                    <span>
                        Organiza tus citas, sin confundirlas con consultas
                        realizadas.
                    </span>
                </div>
                <button
                    type="button"
                    className={styles.primary}
                    onClick={openNew}
                >
                    <LuPlus aria-hidden="true" /> Nueva cita
                </button>
            </header>
            <p className={styles.demo}>
                <LuFlaskConical aria-hidden="true" /> Datos ficticios · Cambios
                solo en memoria durante esta sesión. Recargar descarta los
                cambios. Sin guardado, API, recordatorios ni avisos enviados.
            </p>
            <p className={styles.zone}>
                Zona horaria del navegador: <strong>{timeZone}</strong>. Captura
                y visualización usan esta zona; no es una zona fija del
                consultorio.
            </p>
            {feedback && (
                <p
                    className={styles.feedback}
                    role="status"
                >
                    {feedback}
                </p>
            )}
            <section
                className={styles.panel}
                aria-label="Agenda de citas"
            >
                <div className={styles.filters}>
                    <label>
                        Buscar paciente o motivo
                        <input
                            type="search"
                            value={query}
                            onChange={changeQuery}
                            placeholder="Nombre, identificador o motivo"
                        />
                    </label>
                    <label>
                        Estado de las citas
                        <select
                            value={status}
                            onChange={changeStatus}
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
                <div className={styles.toolbar}>
                    <div className={styles.navigation}>
                        <button
                            type="button"
                            aria-label="Periodo anterior"
                            onClick={previous}
                        >
                            <LuChevronLeft aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={today}
                        >
                            Hoy
                        </button>
                        <button
                            type="button"
                            aria-label="Periodo siguiente"
                            onClick={next}
                        >
                            <LuChevronRight aria-hidden="true" />
                        </button>
                    </div>
                    <h2 aria-live="polite">{dateLabel}</h2>
                    <div
                        role="group"
                        aria-label="Vistas de la agenda"
                        className={styles.views}
                    >
                        {views.map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                aria-pressed={view === item.id}
                                onClick={() => setView(item.id)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className={styles.dateRow}>
                    <label>
                        Ir a fecha
                        <input
                            type="date"
                            value={agendaDate(date)}
                            onChange={changeDate}
                        />
                    </label>
                    <p>
                        {view === 'list'
                            ? 'Citas del mes seleccionado, ordenadas por fecha y hora.'
                            : 'Selecciona una cita para ver acciones o un espacio para preparar una nueva.'}
                    </p>
                </div>
                {view === 'list' ? (
                    <div className={styles.list}>
                        {!list.length ? (
                            <p className={styles.empty}>
                                No hay citas en este mes con los filtros
                                seleccionados.
                            </p>
                        ) : (
                            <ul>
                                {list.map((appointment) => (
                                    <li key={appointment.id}>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openAppointment(appointment)
                                            }
                                            aria-label={`Ver cita de ${patientForAppointment(appointment)?.name || appointment.patientId} · ${agendaDateLabel(appointment.startsAt)} · ${agendaTime(appointment.startsAt)}`}
                                        >
                                            <span className={styles.listDate}>
                                                <LuCalendarDays aria-hidden="true" />
                                                {agendaDateLabel(
                                                    appointment.startsAt
                                                )}
                                                <strong>
                                                    {agendaTime(
                                                        appointment.startsAt
                                                    )}{' '}
                                                    –{' '}
                                                    {agendaTime(
                                                        appointment.endsAt
                                                    )}
                                                </strong>
                                            </span>
                                            <span
                                                className={styles.listPatient}
                                            >
                                                <strong>
                                                    {patientForAppointment(
                                                        appointment
                                                    )?.name ||
                                                        appointment.patientId}
                                                </strong>
                                                <span>
                                                    {appointment.reason}
                                                </span>
                                            </span>
                                            <span
                                                className={
                                                    styles[appointment.status]
                                                }
                                            >
                                                {statusLabel(
                                                    appointment.status
                                                )}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                ) : (
                    <Suspense
                        fallback={
                            <p
                                role="status"
                                className={styles.empty}
                            >
                                Cargando calendario…
                            </p>
                        }
                    >
                        <AgendaCalendar
                            events={events}
                            date={date}
                            view={view}
                            onNavigate={setDate}
                            onSelectEvent={openEvent}
                            onKeyPressEvent={openEventByKey}
                            onSelectSlot={selectSlot}
                            onView={changeCalendarView}
                        />
                    </Suspense>
                )}
                <ul
                    className={styles.legend}
                    aria-label="Estados de las citas"
                >
                    {appointmentStatuses.map((item) => (
                        <li
                            key={item.value}
                            className={styles[item.value]}
                        >
                            {item.label}
                        </li>
                    ))}
                </ul>
            </section>
            {editor && (
                <Dialog
                    isOpen
                    onClose={closeDialog}
                    ariaLabel={editor.id ? 'Reprogramar cita' : 'Nueva cita'}
                >
                    <AppointmentForm
                        initialValues={editor.draft}
                        appointmentId={editor.id}
                        timeZone={timeZone}
                        onApplied={applied}
                        onCancel={closeDialog}
                    />
                </Dialog>
            )}
            {selected && (
                <Dialog
                    isOpen
                    onClose={closeDialog}
                    ariaLabel="Detalle de cita"
                >
                    <AppointmentDetail
                        appointment={selected}
                        timeZone={timeZone}
                        onEdit={editAppointment}
                        onStatusChange={updatedStatus}
                        onClose={closeDialog}
                    />
                </Dialog>
            )}
        </>
    );
}
