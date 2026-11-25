import ApiNotice from '../ApiNotice';
import { errorMessage } from '../../api/errors';
import { useAdminOverview } from './useAdminOverview';
import styles from './AdminOverview.module.css';
export default function AdminOverview() {
    const query = useAdminOverview();
    return (
        <section>
            <h2>Resumen administrativo</h2>
            {query.isPending ? (
                <p role="status">Cargando resumen…</p>
            ) : query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar el resumen"
                    message={errorMessage(query.error)}
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <dl className={styles.metrics}>
                    {[
                        ['Usuarios', query.data.users],
                        ['Cuentas bloqueadas', query.data.blockedUsers],
                        ['Nutriólogos', query.data.nutritionists],
                        ['Tickets activos', query.data.activeTickets]
                    ].map(([label, value]) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </section>
    );
}
