import ApiNotice from '../ApiNotice';
import { errorMessage } from '../../api/errors';
import { useAdminOverview } from './useAdminOverview';
import styles from './AdminOverview.module.css';
import { Link } from 'react-router-dom';
import {
    LuArrowUpRight,
    LuUsers,
    LuShieldAlert,
    LuHeartPulse,
    LuLifeBuoy,
    LuHistory,
    LuShieldCheck
} from 'react-icons/lu';
const metrics = [
    {
        key: 'users',
        label: 'Usuarios',
        icon: LuUsers,
        caption: 'Cuentas en la plataforma'
    },
    {
        key: 'blockedUsers',
        label: 'Cuentas bloqueadas',
        icon: LuShieldAlert,
        caption: 'Acceso suspendido'
    },
    {
        key: 'nutritionists',
        label: 'Nutriólogos',
        icon: LuHeartPulse,
        caption: 'Profesionales registrados'
    },
    {
        key: 'activeTickets',
        label: 'Tickets activos',
        icon: LuLifeBuoy,
        caption: 'Solicitudes en seguimiento'
    }
] as const;
export default function AdminOverview() {
    const query = useAdminOverview();
    return (
        <section className={styles.root}>
            <header className={styles.heading}>
                <p className={styles.eyebrow}>VISTA GENERAL</p>
                <h1>Control de cuentas y soporte</h1>
                <p>
                    Todo lo que necesitas para acompañar a tu comunidad, en un
                    solo lugar.
                </p>
            </header>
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
                    {metrics.map(({ key, label, icon: Icon, caption }) => (
                        <div key={key}>
                            <dt>
                                <span className={styles.metricIcon}>
                                    <Icon aria-hidden="true" />
                                </span>
                                {label}
                            </dt>
                            <dd>{query.data[key]}</dd>
                            <p>{caption}</p>
                        </div>
                    ))}
                </dl>
            )}
            <section
                className={styles.shortcuts}
                aria-label="Accesos rápidos"
            >
                <div className={styles.sectionHeading}>
                    <h2>¿Por dónde empezamos?</h2>
                    <p>Accesos rápidos a tu operación diaria.</p>
                </div>
                <Link
                    to="/admin/usuarios"
                    className={styles.shortcut}
                >
                    <span className={styles.shortcutIcon}>
                        <LuUsers aria-hidden="true" />
                    </span>
                    <div>
                        <h3>Gestionar usuarios</h3>
                        <p>
                            Consulta cuentas y administra su acceso de forma
                            segura.
                        </p>
                    </div>
                    <LuArrowUpRight aria-hidden="true" />
                </Link>
                <Link
                    to="/admin/soporte"
                    className={styles.shortcut}
                >
                    <span className={styles.shortcutIcon}>
                        <LuLifeBuoy aria-hidden="true" />
                    </span>
                    <div>
                        <h3>Atender soporte</h3>
                        <p>
                            Responde dudas y da seguimiento a los tickets de tu
                            comunidad.
                        </p>
                    </div>
                    <LuArrowUpRight aria-hidden="true" />
                </Link>
                <Link
                    to="/admin/bitacora"
                    className={styles.shortcut}
                >
                    <span className={styles.shortcutIcon}>
                        <LuHistory aria-hidden="true" />
                    </span>
                    <div>
                        <h3>Revisar la bitácora</h3>
                        <p>
                            Consulta quién hizo cada cambio y conserva el
                            contexto.
                        </p>
                    </div>
                    <LuArrowUpRight aria-hidden="true" />
                </Link>
            </section>
            <aside className={styles.notice}>
                <LuShieldCheck aria-hidden="true" />
                <p>
                    <strong>Administración con límites claros.</strong> Los
                    expedientes clínicos permanecen privados. Cada cambio de
                    acceso queda registrado en la bitácora.
                </p>
            </aside>
        </section>
    );
}
