import type { SyntheticEvent } from 'react';
import {
    Calendar,
    dateFnsLocalizer,
    type SlotInfo,
    type View
} from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Appointment } from '../Agenda/agendaModel';
import AgendaEventWrapper from '../AgendaEventWrapper';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import styles from './AgendaCalendar.module.css';

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 1 }),
    getDay,
    locales: { 'es-MX': es }
});
const messages = {
    today: 'Hoy',
    previous: 'Anterior',
    next: 'Siguiente',
    month: 'Mes',
    week: 'Semana',
    day: 'Día',
    agenda: 'Listado',
    date: 'Fecha',
    time: 'Hora',
    event: 'Cita',
    allDay: 'Todo el día',
    noEventsInRange: 'No hay citas en este periodo.',
    showMore: (total: number) => `+${total} citas`
};
export interface CalendarAppointment {
    appointment: Appointment;
    title: string;
    start: Date;
    end: Date;
}
interface Props {
    events: CalendarAppointment[];
    date: Date;
    view: 'month' | 'week' | 'day';
    onNavigate: (date: Date) => void;
    onView: (view: View) => void;
    onSelectEvent: (event: CalendarAppointment) => void;
    onKeyPressEvent: (
        event: CalendarAppointment,
        key: SyntheticEvent<HTMLElement>
    ) => void;
    onSelectSlot: (slot: SlotInfo) => void;
}
export default function AgendaCalendar(props: Props) {
    return (
        <div
            className={styles.scroll}
            aria-label="Calendario de citas"
        >
            <div
                className={props.view === 'day' ? styles.day : styles.calendar}
            >
                <Calendar<CalendarAppointment>
                    {...props}
                    localizer={localizer}
                    culture="es-MX"
                    messages={messages}
                    views={['month', 'week', 'day']}
                    toolbar={false}
                    selectable
                    popup
                    step={15}
                    timeslots={2}
                    components={{ eventWrapper: AgendaEventWrapper }}
                    scrollToTime={new Date(2000, 0, 1, 8)}
                    eventPropGetter={(event) => ({
                        className: styles[event.appointment.status]
                    })}
                    tooltipAccessor={(event) =>
                        `${event.title}\n${event.appointment.reason}`
                    }
                />
            </div>
        </div>
    );
}
