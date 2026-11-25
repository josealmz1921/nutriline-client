import { Form } from 'informed';
import { Link } from 'react-router-dom';
import { auditActions } from '../../api/admin';
import { errorMessage } from '../../api/errors';
import Input from '../Input';
import Select from '../Select';
import ApiNotice from '../ApiNotice';
import Pagination from '../Pagination';
import { useAdminAudit } from './useAdminAudit';
import styles from './AdminAudit.module.css';
export default function AdminAudit() {
    const { query, page, filters, invalid, filterKey, filter, setPage } =
        useAdminAudit();
    return (
        <section>
            <h2>Bitácora administrativa</h2>
            <p>
                Bloqueos, desbloqueos y seguimiento de soporte. Fechas del
                filtro en UTC; no incluye datos clínicos ni el texto de los
                mensajes.
            </p>
            <Form
                key={filterKey}
                initialValues={filters}
                onSubmit={filter}
                className={styles.filters}
            >
                <Input
                    identifier="userId"
                    label="ID del usuario afectado"
                    maxLength={36}
                />
                <Select
                    name="action"
                    label="Acción registrada"
                    options={[
                        { value: '', label: 'Todas las acciones' },
                        ...auditActions
                    ]}
                />
                <Input
                    identifier="from"
                    type="date"
                    label="Bitácora desde"
                />
                <Input
                    identifier="to"
                    type="date"
                    label="Bitácora hasta"
                />
                <button type="submit">Filtrar bitácora</button>
            </Form>
            {invalid ? (
                <p role="alert">
                    La fecha Desde no puede ser posterior a Hasta.
                </p>
            ) : query.isPending ? (
                <p role="status">Cargando bitácora…</p>
            ) : query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar la bitácora"
                    message={errorMessage(query.error)}
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <>
                    {!query.data.data.length && (
                        <p>No hay eventos con estos filtros.</p>
                    )}
                    <ol className={styles.events}>
                        {query.data.data.map((event) => (
                            <li key={event.id}>
                                <h3>
                                    {auditActions.find(
                                        (a) => a.value === event.action
                                    )?.label ?? event.action}
                                </h3>
                                <time dateTime={event.createdAt}>
                                    {new Date(event.createdAt).toLocaleString(
                                        'es-MX'
                                    )}
                                </time>
                                <p>Realizado por: {event.actorEmail}</p>
                                <p>
                                    Usuario afectado:{' '}
                                    <Link
                                        to={`/admin/usuarios/${event.userId}`}
                                    >
                                        {event.userEmail}
                                    </Link>
                                </p>
                                {event.reason && (
                                    <p className={styles.reason}>
                                        Motivo: {event.reason}
                                    </p>
                                )}
                                {event.ticketId && (
                                    <Link
                                        to={`/admin/soporte?ticketId=${event.ticketId}`}
                                    >
                                        Ver ticket y seguimiento
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ol>
                    <Pagination
                        page={page}
                        pageCount={Math.max(
                            1,
                            Math.ceil(query.data.meta.total / 10)
                        )}
                        total={query.data.meta.total}
                        first={query.data.data.length ? (page - 1) * 10 + 1 : 0}
                        last={Math.min(page * 10, query.data.meta.total)}
                        itemLabel="eventos"
                        ariaLabel="Paginación de bitácora"
                        busy={query.isFetching}
                        onPageChange={setPage}
                    />
                </>
            )}
        </section>
    );
}
