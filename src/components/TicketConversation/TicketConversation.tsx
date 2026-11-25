import { Form } from 'informed';
import {
    isActiveTicket,
    statusLabel,
    ticketPriorities,
    ticketStatuses
} from '../../api/support';
import { errorMessage } from '../../api/errors';
import Dialog from '../Dialog';
import ApiNotice from '../ApiNotice';
import Textarea from '../Textarea';
import Select from '../Select';
import Pagination from '../Pagination';
import { useTicketConversation, validateReply } from './useTicketConversation';
import styles from './TicketConversation.module.css';

export default function TicketConversation({
    id,
    admin,
    onClose
}: {
    id: string;
    admin: boolean;
    onClose: () => void;
}) {
    const state = useTicketConversation(id, admin, onClose);
    const ticket = state.detail.data;
    return (
        <Dialog
            isOpen
            wide
            stickyClose
            ariaLabel="Conversación de soporte"
            onClose={state.closeDialog}
        >
            <article className={styles.root}>
                {state.detail.isPending ? (
                    <p role="status">Cargando ticket…</p>
                ) : state.detail.isError ? (
                    <ApiNotice
                        error
                        title="No pudimos cargar el ticket"
                        message={errorMessage(state.detail.error)}
                        onRetry={() => {
                            void state.detail.refetch();
                        }}
                    />
                ) : (
                    ticket && (
                        <>
                            <h2>{ticket.subject}</h2>
                            <p>
                                {statusLabel(ticket.status)} · Prioridad:{' '}
                                {ticketPriorities.find(
                                    (p) => p.value === ticket.priority
                                )?.label ?? ticket.priority}
                            </p>
                            <p>
                                Responsable:{' '}
                                {ticket.assignedTo?.email ?? 'Sin asignar'}
                            </p>
                            {admin && (
                                <p>
                                    Nutriólogo:{' '}
                                    {ticket.nutritionist.displayName} ·{' '}
                                    {ticket.nutritionist.user.email}
                                </p>
                            )}
                            {ticket.paymentId && (
                                <p>
                                    Referencia interna del pago:{' '}
                                    {ticket.paymentId}
                                </p>
                            )}
                            <section aria-label="Mensajes del ticket">
                                <h3>Conversación</h3>
                                {state.messages.isPending ? (
                                    <p role="status">Cargando mensajes…</p>
                                ) : state.messages.isError ? (
                                    <ApiNotice
                                        error
                                        title="No pudimos cargar los mensajes"
                                        message={errorMessage(
                                            state.messages.error
                                        )}
                                        onRetry={() => {
                                            void state.messages.refetch();
                                        }}
                                    />
                                ) : (
                                    <>
                                        <ol className={styles.messages}>
                                            {state.messages.data.data.map(
                                                (message) => (
                                                    <li key={message.id}>
                                                        <strong>
                                                            {message.author
                                                                .role ===
                                                            'ADMIN'
                                                                ? 'Administración'
                                                                : 'Nutriólogo'}
                                                        </strong>
                                                        <time
                                                            dateTime={
                                                                message.createdAt
                                                            }
                                                        >
                                                            {new Date(
                                                                message.createdAt
                                                            ).toLocaleString(
                                                                'es-MX'
                                                            )}
                                                        </time>
                                                        <p>{message.body}</p>
                                                    </li>
                                                )
                                            )}
                                        </ol>
                                        <Pagination
                                            page={state.page}
                                            pageCount={Math.max(
                                                1,
                                                Math.ceil(
                                                    state.messages.data.meta
                                                        .total / 10
                                                )
                                            )}
                                            total={
                                                state.messages.data.meta.total
                                            }
                                            first={
                                                state.messages.data.data.length
                                                    ? (state.page - 1) * 10 + 1
                                                    : 0
                                            }
                                            last={Math.min(
                                                state.page * 10,
                                                state.messages.data.meta.total
                                            )}
                                            itemLabel="mensajes"
                                            ariaLabel="Paginación de mensajes"
                                            onPageChange={state.setPage}
                                            busy={state.messages.isFetching}
                                        />
                                    </>
                                )}
                            </section>
                            {isActiveTicket(ticket.status) ? (
                                <>
                                    <Form
                                        formApiRef={state.formApi}
                                        initialValues={{ body: '' }}
                                        onSubmit={state.submitReply}
                                        validateFields={validateReply}
                                        focusOnInvalid
                                    >
                                        <fieldset
                                            disabled={
                                                state.reply.isPending ||
                                                state.update.isPending
                                            }
                                        >
                                            <Textarea
                                                identifier="body"
                                                label="Responder al ticket"
                                                maxLength={4000}
                                            />
                                            <button
                                                className={styles.action}
                                                type="submit"
                                            >
                                                {state.reply.isPending
                                                    ? 'Enviando…'
                                                    : 'Enviar respuesta'}
                                            </button>
                                        </fieldset>
                                    </Form>
                                    {!admin && (
                                        <button
                                            className={styles.secondary}
                                            type="button"
                                            onClick={state.closeTicket}
                                            disabled={
                                                state.update.isPending ||
                                                state.reply.isPending
                                            }
                                        >
                                            Cerrar ticket y liberar espacio
                                        </button>
                                    )}
                                </>
                            ) : (
                                <p>
                                    Ticket finalizado. Se conserva el historial;
                                    no admite nuevas respuestas.
                                </p>
                            )}
                            {state.reply.isError && (
                                <p role="alert">
                                    {errorMessage(state.reply.error)} Reintentar
                                    el mismo texto no duplica la respuesta.
                                </p>
                            )}
                            {admin && (
                                <section aria-label="Administrar ticket">
                                    <h3>Gestión del ticket</h3>
                                    <Form
                                        key={ticket.version}
                                        initialValues={{
                                            status: ticket.status,
                                            priority: ticket.priority
                                        }}
                                        onSubmit={state.submitChanges}
                                    >
                                        <fieldset
                                            disabled={
                                                state.update.isPending ||
                                                state.reply.isPending
                                            }
                                        >
                                            <Select
                                                name="status"
                                                label="Estado del ticket"
                                                options={ticketStatuses}
                                            />
                                            <Select
                                                name="priority"
                                                label="Prioridad del ticket"
                                                options={ticketPriorities}
                                            />
                                            <button
                                                className={styles.action}
                                                type="submit"
                                            >
                                                Guardar cambios del ticket
                                            </button>
                                        </fieldset>
                                    </Form>
                                    <button
                                        className={styles.secondary}
                                        type="button"
                                        disabled={
                                            state.update.isPending ||
                                            ticket.assignedToId ===
                                                state.account
                                        }
                                        onClick={state.assignToMe}
                                    >
                                        Asignarme ticket
                                    </button>
                                    <button
                                        className={styles.secondary}
                                        type="button"
                                        disabled={
                                            state.update.isPending ||
                                            !ticket.assignedToId
                                        }
                                        onClick={state.unassign}
                                    >
                                        Quitar responsable
                                    </button>
                                </section>
                            )}
                            {state.update.isError && (
                                <p role="alert">
                                    {errorMessage(state.update.error)}
                                </p>
                            )}
                            <details>
                                <summary>Historial de seguimiento</summary>
                                {state.events.isPending ? (
                                    <p>Cargando seguimiento…</p>
                                ) : state.events.isError ? (
                                    <ApiNotice
                                        error
                                        title="No pudimos cargar el seguimiento"
                                        message={errorMessage(
                                            state.events.error
                                        )}
                                        onRetry={() => {
                                            void state.events.refetch();
                                        }}
                                    />
                                ) : (
                                    <>
                                        <ul>
                                            {state.events.data.data.map(
                                                (event) => (
                                                    <li key={event.id}>
                                                        <p>
                                                            {new Date(
                                                                event.createdAt
                                                            ).toLocaleString(
                                                                'es-MX'
                                                            )}{' '}
                                                            ·{' '}
                                                            {event.actor
                                                                .role ===
                                                            'ADMIN'
                                                                ? 'Administración'
                                                                : 'Nutriólogo'}{' '}
                                                            ·{' '}
                                                            {event.action ===
                                                            'CREATED'
                                                                ? 'Ticket creado'
                                                                : event.action ===
                                                                    'REPLIED'
                                                                  ? 'Respuesta enviada'
                                                                  : 'Ticket actualizado'}
                                                        </p>
                                                        {admin && (
                                                            <pre>
                                                                {JSON.stringify(
                                                                    event.details,
                                                                    null,
                                                                    2
                                                                )}
                                                            </pre>
                                                        )}
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                        <Pagination
                                            page={state.eventPage}
                                            pageCount={Math.max(
                                                1,
                                                Math.ceil(
                                                    state.events.data.meta
                                                        .total / 10
                                                )
                                            )}
                                            total={state.events.data.meta.total}
                                            first={
                                                state.events.data.data.length
                                                    ? (state.eventPage - 1) *
                                                          10 +
                                                      1
                                                    : 0
                                            }
                                            last={Math.min(
                                                state.eventPage * 10,
                                                state.events.data.meta.total
                                            )}
                                            itemLabel="eventos"
                                            ariaLabel="Paginación de seguimiento"
                                            onPageChange={state.setEventPage}
                                        />
                                    </>
                                )}
                            </details>
                        </>
                    )
                )}
            </article>
        </Dialog>
    );
}
