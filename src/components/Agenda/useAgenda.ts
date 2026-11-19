import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type SyntheticEvent
} from 'react';
import {
    addDays,
    addMonths,
    addWeeks,
    endOfMonth,
    endOfWeek,
    startOfMonth,
    startOfWeek
} from 'date-fns';
import type { SlotInfo, View } from 'react-big-calendar';
import { useAgendaStore } from './agendaStore';
import {
    activeAppointment,
    agendaDate,
    agendaTime,
    appointmentDraft,
    filterAppointments,
    patientForAppointment,
    statusLabel,
    type AgendaView,
    type Appointment
} from './agendaModel';

export function useAgenda() {
    const appointments = useAgendaStore((state) => state.appointments);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const [date, setDate] = useState(() => new Date());
    const [view, setView] = useState<AgendaView>(() =>
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(max-width: 767px)').matches
            ? 'list'
            : 'month'
    );
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editor, setEditor] = useState<{
        id?: string;
        draft: ReturnType<typeof appointmentDraft>;
    } | null>(null);
    const [feedback, setFeedback] = useState('');
    useEffect(() => {
        document.title = 'Agenda · nutri.io';
        headingRef.current?.focus();
    }, []);
    const filtered = filterAppointments(appointments, query, status);
    const events = filtered.map((appointment) => ({
        appointment,
        title: `${agendaTime(appointment.startsAt)} · ${patientForAppointment(appointment)?.name || appointment.patientId} · ${statusLabel(appointment.status)}`,
        start: new Date(appointment.startsAt),
        end: new Date(appointment.endsAt)
    }));
    const monthStart = startOfMonth(date).getTime();
    const monthEnd = endOfMonth(date).getTime();
    const list = filtered.filter(
        (item) =>
            Date.parse(item.startsAt) >= monthStart &&
            Date.parse(item.startsAt) <= monthEnd
    );
    const navigate = (direction: number) =>
        setDate((previous) =>
            view === 'day'
                ? addDays(previous, direction)
                : view === 'week'
                  ? addWeeks(previous, direction)
                  : addMonths(previous, direction)
        );
    const closeDialog = () => {
        setSelectedId(null);
        setEditor(null);
    };
    const openNew = () => {
        setSelectedId(null);
        setEditor({ draft: appointmentDraft() });
    };
    const selectSlot = (slot: SlotInfo) => {
        const start = new Date(slot.start);
        let end = new Date(slot.end);
        if (view === 'month' || agendaDate(start) !== agendaDate(end)) {
            start.setHours(9, 0, 0, 0);
            end = new Date(start.getTime() + 60 * 60000);
        }
        setSelectedId(null);
        setEditor({ draft: appointmentDraft(undefined, { start, end }) });
    };
    const openAppointment = (appointment: Appointment) => {
        setEditor(null);
        setSelectedId(appointment.id);
    };
    const openEvent = (event: (typeof events)[number]) =>
        openAppointment(event.appointment);
    const openEventByKey = (
        event: (typeof events)[number],
        key: SyntheticEvent<HTMLElement>
    ) => {
        if ('key' in key && ['Enter', ' '].includes(String(key.key))) {
            key.preventDefault();
            openEvent(event);
        }
    };
    const changeCalendarView = (next: View) => {
        if (next === 'month' || next === 'week' || next === 'day')
            setView(next);
    };
    const selected = appointments.find((item) => item.id === selectedId);
    const editAppointment = () => {
        if (selected && activeAppointment(selected)) {
            setEditor({ id: selected.id, draft: appointmentDraft(selected) });
            setSelectedId(null);
        }
    };
    const applied = (appointment: Appointment) => {
        setDate(new Date(appointment.startsAt));
        setQuery('');
        setStatus('');
        closeDialog();
        setFeedback(
            'Cita actualizada solo en la demostración. No se guardó ni se envió ningún aviso.'
        );
    };
    const updatedStatus = (appointment: Appointment) =>
        setFeedback(
            `Estado de demostración: ${statusLabel(appointment.status)}. No registra una consulta ni envía avisos.`
        );
    return {
        headingRef,
        date,
        view,
        query,
        status,
        events,
        list,
        selected,
        editor,
        feedback,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        dateLabel:
            view === 'week'
                ? `${startOfWeek(date, { weekStartsOn: 1 }).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })} – ${endOfWeek(date, { weekStartsOn: 1 }).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : date.toLocaleDateString(
                      'es-MX',
                      view === 'day'
                          ? {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            }
                          : { month: 'long', year: 'numeric' }
                  ),
        setView,
        setDate,
        changeCalendarView,
        previous: () => navigate(-1),
        next: () => navigate(1),
        today: () => setDate(new Date()),
        changeQuery: (event: ChangeEvent<HTMLInputElement>) =>
            setQuery(event.target.value),
        changeStatus: (event: ChangeEvent<HTMLSelectElement>) =>
            setStatus(event.target.value),
        changeDate: (event: ChangeEvent<HTMLInputElement>) => {
            const next = new Date(`${event.target.value}T12:00:00`);
            if (Number.isFinite(next.getTime())) setDate(next);
        },
        openNew,
        selectSlot,
        openAppointment,
        openEvent,
        openEventByKey,
        closeDialog,
        editAppointment,
        applied,
        updatedStatus
    };
}
