import { Form } from 'informed';
import { Link } from 'react-router-dom';
import Textarea from '../Textarea';
import ApiNotice from '../ApiNotice';
import SupportDesk from '../SupportDesk';
import { errorMessage } from '../../api/errors';
import { useAdminUserDetail, validateReason } from './useAdminUserDetail';
import styles from './AdminUserDetail.module.css';
export default function AdminUserDetail() {
    const { query, mutation, formApi, canManage, submit } =
        useAdminUserDetail();
    return (
        <section>
            <Link to="/admin/usuarios">Volver a usuarios</Link>
            <h2>Detalle de usuario</h2>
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
                        <h3>
                            {query.data.nutritionistProfile?.displayName ??
                                query.data.email}
                        </h3>
                        <p>
                            {query.data.email} ·{' '}
                            {query.data.role === 'ADMIN'
                                ? 'Administrador'
                                : 'Nutriólogo'}
                        </p>
                        <p>
                            {query.data.status === 'ACTIVE'
                                ? 'Cuenta activa'
                                : 'Cuenta bloqueada'}
                        </p>
                        <Link to={`/admin/bitacora?userId=${query.data.id}`}>
                            Ver bitácora de este usuario
                        </Link>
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
                                    <button type="submit">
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
                            <p role="alert">{errorMessage(mutation.error)}</p>
                        )}
                        {mutation.isSuccess && (
                            <p role="status">
                                Estado actualizado y registrado en la bitácora.
                            </p>
                        )}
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
