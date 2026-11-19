import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import {
    addDays,
    addMonths,
    addWeeks,
    endOfMonth,
    endOfWeek,
    startOfDay,
    startOfMonth,
    startOfWeek
} from 'date-fns';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SlotInfo, View } from 'react-big-calendar';
import { useSessionStore } from '../../auth/sessionStore';
import {
    appointmentsKey,
    appointmentsQuery,
    type ApiAppointment
} from '../../api/appointments';
import {
    agendaDate,
    agendaTime,
    statusLabel,
    type AgendaView
} from '../Agenda/agendaModel';
import type { CalendarAppointment } from '../AgendaCalendar/AgendaCalendar';

export function useApiAgenda() {
    const account = useSessionStore((state) => state.user?.id || '');
    const client = useQueryClient();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const [date, setDate] = useState(() => new Date());
    const [view, setView] = useState<AgendaView>(() =>
        window.matchMedia?.('(max-width: 767px)').matches ? 'list' : 'month'
    );
    const [search, setSearch] = useState(''),
        [debounced, setDebounced] = useState(''),
        [status, setStatus] = useState('');
    const [dialog, setDialog] = useState<{
        id?: string;
        slot?: { start: Date; end: Date };
    } | null>(null);
    const [notice, setNotice] = useState('');
    useEffect(() => {
        document.title = 'Agenda · nutri.io';
        headingRef.current?.focus();
    }, []);
    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(search.trim()), 250);
        return () => window.clearTimeout(timer);
    }, [search]);
    const start =
        view === 'day'
            ? startOfDay(date)
            : view === 'week'
              ? startOfWeek(date, { weekStartsOn: 1 })
              : view === 'list'
                ? startOfMonth(date)
                : startOfWeek(startOfMonth(date), { weekStartsOn: 1 });
    const end =
        view === 'day'
            ? addDays(start, 1)
            : view === 'week'
              ? addWeeks(start, 1)
              : view === 'list'
                ? addMonths(start, 1)
                : addDays(
                      startOfDay(
                          endOfWeek(endOfMonth(date), { weekStartsOn: 1 })
                      ),
                      1
                  );
    const query = useQuery(
        appointmentsQuery(
            account,
            start.toISOString(),
            end.toISOString(),
            debounced,
            status
        )
    );
    const events = (query.data ?? []).map((appointment) => ({
        appointment,
        title: `${agendaTime(appointment.startsAt)} · ${appointment.patient.fullName} · ${statusLabel(appointment.status)}`,
        start: new Date(appointment.startsAt),
        end: new Date(appointment.endsAt)
    }));
    const openEvent = (event: CalendarAppointment) =>
        setDialog({ id: event.appointment.id });
    const openEventByKey = (
        event: CalendarAppointment,
        key: SyntheticEvent<HTMLElement>
    ) => {
        if ('key' in key && ['Enter', ' '].includes(String(key.key))) {
            key.preventDefault();
            openEvent(event);
        }
    };
    const selectSlot = (slot: SlotInfo) => {
        const start = new Date(slot.start);
        let end = new Date(slot.end);
        if (view === 'month' || agendaDate(start) !== agendaDate(end)) {
            start.setHours(9, 0, 0, 0);
            end = new Date(start.getTime() + 3600000);
        }
        setDialog({ slot: { start, end } });
    };
    const navigate = (direction: number) =>
        setDate((value) =>
            view === 'day'
                ? addDays(value, direction)
                : view === 'week'
                  ? addWeeks(value, direction)
                  : addMonths(value, direction)
        );
    const applied = (row: ApiAppointment) => {
        setDialog(null);
        setDate(new Date(row.startsAt));
        setSearch('');
        setStatus('');
        setNotice(
            `Cita guardada · ${statusLabel(row.status)} · Versión ${row.version}. No se creó consulta ni se enviaron avisos.`
        );
        void client.invalidateQueries({ queryKey: appointmentsKey(account) });
    };
    return {
        headingRef,
        date,
        setDate,
        view,
        setView,
        search,
        setSearch,
        status,
        setStatus,
        query,
        events,
        dialog,
        notice,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        dateLabel: `${start.toLocaleDateString('es-MX')} – ${addDays(end, -1).toLocaleDateString('es-MX')}`,
        previous: () => navigate(-1),
        next: () => navigate(1),
        today: () => setDate(new Date()),
        openNew: () => setDialog({}),
        close: () => setDialog(null),
        selectSlot,
        openEvent,
        openEventByKey,
        openAppointment: (row: ApiAppointment) => setDialog({ id: row.id }),
        applied,
        changeView: (value: View) => {
            if (['month', 'week', 'day'].includes(value))
                setView(value as AgendaView);
        },
        changeDate: (value: string) => {
            const next = new Date(`${value}T12:00:00`);
            if (Number.isFinite(next.getTime())) setDate(next);
        }
    };
}
