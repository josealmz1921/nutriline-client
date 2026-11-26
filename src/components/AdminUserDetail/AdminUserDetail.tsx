import { Form } from 'informed';
import { Link } from 'react-router-dom';
import Textarea from '../Textarea';
import ApiNotice from '../ApiNotice';
import SupportDesk from '../SupportDesk';
import { errorMessage } from '../../api/errors';
import { useAdminUserDetail, validateReason } from './useAdminUserDetail';
import styles from './AdminUserDetail.module.css';
import {
    LuArrowLeft,
    LuHistory,
    LuShieldAlert,
    LuShieldCheck,
    LuUserRound
} from 'react-icons/lu';
export default function AdminUserDetail() {
    const { query, mutation, formApi, canManage, submit } =
        useAdminUserDetail();
    return (
        <section className={styles.root}>
            <Link
                to="/admin/usuarios"
                className={styles.back}
            >
                <LuArrowLeft aria-hidden="true" />
                Volver a usuarios
            </Link>
            <header className={styles.heading}>
                <p>GESTIÓN DE CUENTA</p>
                <h1>Detalle de usuario</h1>
                <p>
                    Información de la cuenta, control de acceso y seguimiento de
                    soporte.
                </p>
            </header>
            {query.isPending ? (
                <p role="status">Cargando cuenta…</p>
            ) : query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar la cuenta"
                    message={errorMessage(query.error)}
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <>
                    <div className={styles.account}>
                        <div className={styles.identity}>
                            <span className={styles.avatar}>
                                {query.data.role === 'ADMIN' ? (
                                    <LuShieldCheck aria-hidden="true" />
                                ) : (
                                    <LuUserRound aria-hidden="true" />
                                )}
                            </span>
                            <div>
                                <h3>
                                    {query.data.nutritionistProfile
                                        ?.displayName ?? query.data.email}
                                </h3>
                                <p>
                                    {query.data.email} ·{' '}
                                    {query.data.role === 'ADMIN'
                                        ? 'Administrador'
                                        : 'Nutriólogo'}
                                </p>
                            </div>
                            <span
                                className={
                                    query.data.status === 'ACTIVE'
                                        ? styles.active
                                        : styles.blocked
                                }
                            >
                                {query.data.status === 'ACTIVE'
                                    ? 'Cuenta activa'
                                    : 'Cuenta bloqueada'}
                            </span>
                        </div>
                        <Link
                            className={styles.auditLink}
                            to={`/admin/bitacora?userId=${query.data.id}`}
                        >
                            <LuHistory aria-hidden="true" />
                            Ver bitácora de este usuario
                        </Link>
                        <div className={styles.security}>
                            <h2>
                                <LuShieldAlert aria-hidden="true" />
                                Control de acceso
                            </h2>
                            <p>
                                Los cambios requieren un motivo y confirmación.
                                Bloquear una cuenta cierra sus sesiones sin
                                eliminar sus datos.
                            </p>
                            {canManage ? (
                                <Form
                                    formApiRef={formApi}
                                    initialValues={{ reason: '' }}
                                    validateFields={validateReason}
                                    onSubmit={submit}
                                    focusOnInvalid
                                >
                                    <fieldset disabled={mutation.isPending}>
                                        <Textarea
                                            identifier="reason"
                                            label="Motivo del cambio de acceso"
                                            maxLength={1000}
                                        />
                                        <button
                                            type="submit"
                                            className={
                                                query.data.status === 'ACTIVE'
                                                    ? styles.blockButton
                                                    : styles.unblockButton
                                            }
                                        >
                                            {mutation.isPending
                                                ? 'Guardando…'
                                                : query.data.status === 'ACTIVE'
                                                  ? 'Bloquear cuenta'
                                                  : 'Desbloquear cuenta'}
                                        </button>
                                    </fieldset>
                                </Form>
                            ) : (
                                <p>
                                    Las cuentas administradoras están protegidas
                                    contra bloqueo.
                                </p>
                            )}
                            {mutation.isError && (
                                <p role="alert">
                                    {errorMessage(mutation.error)}
                                </p>
                            )}
                            {mutation.isSuccess && (
                                <p role="status">
                                    Estado actualizado y registrado en la
                                    bitácora.
                                </p>
                            )}
                        </div>
                    </div>
                    {query.data.nutritionistProfile && (
                        <SupportDesk
                            key={query.data.id}
                            admin
                            nutritionistId={query.data.nutritionistProfile.id}
                        />
                    )}
                </>
            )}
        </section>
    );
}
