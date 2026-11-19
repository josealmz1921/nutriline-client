import {
    cloneElement,
    isValidElement,
    type HTMLAttributes,
    type PropsWithChildren
} from 'react';
import type { EventWrapperProps } from 'react-big-calendar';
import type { CalendarAppointment } from '../AgendaCalendar/AgendaCalendar';
import { agendaDateLabel } from '../Agenda/agendaModel';

// La vista mensual del proveedor no añade foco/rol a sus eventos. Conservamos
// sus manejadores originales y habilitamos acceso por teclado y lector de pantalla.
export default function AgendaEventWrapper({
    children,
    event
}: PropsWithChildren<EventWrapperProps<CalendarAppointment>>) {
    return isValidElement<HTMLAttributes<HTMLElement>>(children)
        ? cloneElement(children, {
              tabIndex: 0,
              role: 'button',
              'aria-label': `Ver cita · ${event.title} · ${agendaDateLabel(event.appointment.startsAt)}`
          })
        : children;
}
