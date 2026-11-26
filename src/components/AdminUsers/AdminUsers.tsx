import { Form } from 'informed';
import { Link } from 'react-router-dom';
import Input from '../Input';
import ApiNotice from '../ApiNotice';
import Pagination from '../Pagination';
import { errorMessage } from '../../api/errors';
import { useAdminUsers } from './useAdminUsers';
import styles from './AdminUsers.module.css';
import {
    LuUsers,
    LuSearch,
    LuArrowUpRight,
    LuShieldCheck,
    LuUserRound
} from 'react-icons/lu';
export default function AdminUsers() {
    const { query, page, search, searchUsers, setPage } = useAdminUsers();
    return (
        <section className={styles.root}>
            <header className={styles.heading}>
                <div>
                    <p className={styles.eyebrow}>COMUNIDAD</p>
                    <h1>Usuarios</h1>
                    <p>
                        Encuentra una cuenta, revisa su actividad y administra
                        su acceso.
                    </p>
                </div>
                <span className={styles.headingIcon}>
                    <LuUsers aria-hidden="true" />
                </span>
            </header>
            <Form
                key={search}
                initialValues={{ search }}
                onSubmit={searchUsers}
                className={styles.search}
            >
                <Input
                    identifier="search"
                    label="Buscar usuario por nombre o correo"
                    maxLength={150}
                />
                <button
                    type="submit"
                    className={styles.searchButton}
                >
                    <LuSearch aria-hidden="true" />
                    Buscar
                </button>
            </Form>
            {query.isPending ? (
                <p role="status">Cargando usuarios…</p>
            ) : query.isError ? (
                <ApiNotice
                    error
                    title="No pudimos cargar los usuarios"
                    message={errorMessage(query.error)}
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <>
                    {!query.data.data.length && (
                        <div className={styles.empty}>
                            <LuSearch aria-hidden="true" />
                            <p>No hay usuarios con esta búsqueda.</p>
                            <span>
                                Prueba con otro nombre o correo electrónico.
                            </span>
                        </div>
                    )}
                    {query.data.data.length > 0 && (
                        <p className={styles.resultCount}>
                            {query.data.meta.total} usuarios encontrados
                        </p>
                    )}
                    <ul className={styles.cards}>
                        {query.data.data.map((user) => (
                            <li key={user.id}>
                                <div className={styles.cardHeader}>
                                    <span className={styles.avatar}>
                                        {user.role === 'ADMIN' ? (
                                            <LuShieldCheck aria-hidden="true" />
                                        ) : (
                                            <LuUserRound aria-hidden="true" />
                                        )}
                                    </span>
                                    <span
                                        className={
                                            user.status === 'ACTIVE'
                                                ? styles.active
                                                : styles.blocked
                                        }
                                    >
                                        {user.status === 'ACTIVE'
                                            ? 'Cuenta activa'
                                            : 'Cuenta bloqueada'}
                                    </span>
                                </div>
                                <h3>
                                    {user.nutritionistProfile?.displayName ??
                                        user.email}
                                </h3>
                                <p className={styles.email}>{user.email}</p>
                                <p className={styles.role}>
                                    {user.role === 'ADMIN'
                                        ? 'Administrador'
                                        : 'Nutriólogo'}
                                </p>
                                <Link
                                    to={`/admin/usuarios/${user.id}`}
                                    aria-label={`Ver cuenta de ${user.email}`}
                                >
                                    Ver cuenta{' '}
                                    <LuArrowUpRight aria-hidden="true" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Pagination
                        page={page}
                        pageCount={Math.max(
                            1,
                            Math.ceil(query.data.meta.total / 10)
                        )}
                        total={query.data.meta.total}
                        first={query.data.data.length ? (page - 1) * 10 + 1 : 0}
                        last={Math.min(page * 10, query.data.meta.total)}
                        itemLabel="usuarios"
                        ariaLabel="Paginación de usuarios"
                        busy={query.isFetching}
                        onPageChange={setPage}
                    />
                </>
            )}
        </section>
    );
}
