import { Form } from 'informed';
import {
    ticketCategories,
    ticketStatuses,
    statusLabel
} from '../../api/support';
import { errorMessage } from '../../api/errors';
import Input from '../Input';
import Textarea from '../Textarea';
import Select from '../Select';
import Dialog from '../Dialog';
import ApiNotice from '../ApiNotice';
import Pagination from '../Pagination';
import TicketConversation from '../TicketConversation';
import { useSupportDesk, validateTicket } from './useSupportDesk';
import styles from './SupportDesk.module.css';
import { Link } from 'react-router-dom';
import {
    LuLifeBuoy,
    LuPlus,
    LuArrowUpRight,
    LuMessageSquare
} from 'react-icons/lu';

export default function SupportDesk({
    admin = false,
    nutritionistId = '',
    paymentId = ''
}: {
    admin?: boolean;
    nutritionistId?: string;
    paymentId?: string;
}) {
    const state = useSupportDesk(admin, nutritionistId, paymentId);
    return (
        <section
            className={styles.root}
            aria-label={admin ? 'Gestión de soporte' : 'Mis tickets de soporte'}
        >
            <header className={styles.heading}>
                <div>
                    <p className={styles.eyebrow}>
                        {admin ? 'ACOMPAÑAMIENTO' : 'ESTAMOS PARA AYUDARTE'}
                    </p>
                    {admin && nutritionistId ? (
                        <h2>Gestión de soporte</h2>
                    ) : (
                        <h1>{admin ? 'Gestión de soporte' : 'Soporte'}</h1>
                    )}
                    <p>
                        {admin
                            ? 'Escucha, responde y da seguimiento a las solicitudes de tu comunidad.'
                            : 'Reporta errores, dudas o problemas de pago. No incluyas contraseñas, datos de tarjeta ni información clínica de pacientes.'}
                    </p>
                </div>
                <span className={styles.headingIcon}>
                    <LuLifeBuoy aria-hidden="true" />
                </span>
            </header>
            {!admin && (
                <p role="status">
                    {state.list.data
                        ? `${state.list.data.meta.activeCount} de 3 tickets activos`
                        : 'Consultando disponibilidad…'}
                    . Abiertos, en atención y esperando respuesta cuentan para
                    el límite.
                </p>
            )}
            {admin && !nutritionistId && (
                <aside className={styles.hint}>
                    <LuLifeBuoy aria-hidden="true" />
                    <div>
                        <p>
                            Para crear un ticket en nombre de un nutriólogo,
                            abre su cuenta. Como administrador puedes superar el
                            límite de 3 tickets activos.
                        </p>
                        <Link to="/admin/usuarios">
                            Ir a usuarios <LuArrowUpRight aria-hidden="true" />
                        </Link>
                    </div>
                </aside>
            )}
            {paymentId && (
                <p>El nuevo ticket quedará asociado al pago: {paymentId}.</p>
            )}
            <button
                className={styles.action}
                type="button"
                onClick={state.openCreate}
                disabled={!state.canCreate}
            >
                <LuPlus aria-hidden="true" />
                Nuevo ticket
            </button>
            {!admin &&
                state.list.data &&
                state.list.data.meta.activeCount >= 3 && (
                    <p>
                        Puedes seguir respondiendo a tus tickets o cerrar uno
                        para liberar espacio.
                    </p>
                )}
            <Form
                initialValues={{ status: '' }}
                onValueChange={state.filter}
            >
                <Select
                    name="status"
                    label="Filtrar tickets por estado"
                    options={[
                        { value: '', label: 'Todos los estados' },
                        ...ticketStatuses
                    ]}
                />
            </Form>
            {state.list.isPending ? (
                <p role="status">Cargando tickets…</p>
            ) : state.list.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar los tickets"
                    message={errorMessage(state.list.error)}
                    onRetry={() => {
                        void state.list.refetch();
                    }}
                />
            ) : (
                <>
                    {!state.list.data.data.length && (
                        <div className={styles.empty}>
                            <LuMessageSquare aria-hidden="true" />
                            <p>No hay tickets con este filtro.</p>
                            <span>
                                Las solicitudes y su seguimiento aparecerán
                                aquí.
                            </span>
                        </div>
                    )}
                    <ul className={styles.list}>
                        {state.list.data.data.map((ticket) => (
                            <li key={ticket.id}>
                                <button
                                    type="button"
                                    onClick={() =>
                                        state.selectTicket(ticket.id)
                                    }
                                    aria-haspopup="dialog"
                                >
                                    <strong>{ticket.subject}</strong>
                                    <span className={styles.ticketMeta}>
                                        <span
                                            className={styles.status}
                                            data-status={ticket.status}
                                        >
                                            {statusLabel(ticket.status)}
                                        </span>
                                        <span>
                                            {ticketCategories.find(
                                                (c) =>
                                                    c.value === ticket.category
                                            )?.label ?? ticket.category}
                                        </span>
                                    </span>
                                    {admin && (
                                        <span>
                                            {ticket.nutritionist.displayName} ·{' '}
                                            {ticket.nutritionist.user.email}
                                        </span>
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <Pagination
                        page={state.page}
                        pageCount={Math.max(
                            1,
                            Math.ceil(state.list.data.meta.total / 10)
                        )}
                        total={state.list.data.meta.total}
                        first={
                            state.list.data.data.length
                                ? (state.page - 1) * 10 + 1
                                : 0
                        }
                        last={Math.min(
                            state.page * 10,
                            state.list.data.meta.total
                        )}
                        itemLabel="tickets"
                        ariaLabel="Paginación de tickets"
                        busy={state.list.isFetching}
                        onPageChange={state.setPage}
                    />
                </>
            )}
            {state.creating && (
                <Dialog
                    isOpen
                    wide
                    stickyClose
                    ariaLabel="Crear ticket de soporte"
                    onClose={state.closeCreate}
                >
                    <div className={styles.form}>
                        <h2>Nuevo ticket</h2>
                        <Form
                            initialValues={{
                                subject: '',
                                category: 'QUESTION',
                                body: ''
                            }}
                            onSubmit={state.submit}
                            validateFields={validateTicket}
                            focusOnInvalid
                        >
                            <fieldset disabled={state.mutation.isPending}>
                                <Select
                                    name="category"
                                    label="Categoría del ticket"
                                    options={ticketCategories}
                                />
                                <Input
                                    identifier="subject"
                                    label="Asunto del ticket"
                                    maxLength={150}
                                />
                                <Textarea
                                    identifier="body"
                                    label="Describe tu duda o error"
                                    maxLength={4000}
                                />
                                <button
                                    type="submit"
                                    className={styles.action}
                                >
                                    {state.mutation.isPending
                                        ? 'Enviando…'
                                        : 'Enviar ticket'}
                                </button>
                            </fieldset>
                        </Form>
                        {state.mutation.isError && (
                            <p role="alert">
                                {errorMessage(state.mutation.error)} Puedes
                                reintentar el mismo envío sin duplicarlo.
                            </p>
                        )}
                    </div>
                </Dialog>
            )}
            {state.selected && (
                <TicketConversation
                    key={state.selected}
                    id={state.selected}
                    admin={admin}
                    onClose={state.closeTicket}
                />
            )}
        </section>
    );
}
