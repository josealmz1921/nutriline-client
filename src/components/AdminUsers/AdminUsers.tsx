import { Form } from 'informed';
import { Link } from 'react-router-dom';
import Input from '../Input';
import ApiNotice from '../ApiNotice';
import Pagination from '../Pagination';
import { errorMessage } from '../../api/errors';
import { useAdminUsers } from './useAdminUsers';
import styles from './AdminUsers.module.css';
export default function AdminUsers() {
    const { query, page, search, searchUsers, setPage } = useAdminUsers();
    return (
        <section>
            <h2>Usuarios</h2>
            <Form
                key={search}
                initialValues={{ search }}
                onSubmit={searchUsers}
            >
                <Input
                    identifier="search"
                    label="Buscar usuario por nombre o correo"
                    maxLength={150}
                />
                <button type="submit">Buscar</button>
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
                        <p>No hay usuarios con esta búsqueda.</p>
                    )}
                    <ul className={styles.cards}>
                        {query.data.data.map((user) => (
                            <li key={user.id}>
                                <h3>
                                    {user.nutritionistProfile?.displayName ??
                                        user.email}
                                </h3>
                                <p>
                                    {user.email} ·{' '}
                                    {user.role === 'ADMIN'
                                        ? 'Administrador'
                                        : 'Nutriólogo'}
                                </p>
                                <p>
                                    {user.status === 'ACTIVE'
                                        ? 'Cuenta activa'
                                        : 'Cuenta bloqueada'}
                                </p>
                                <Link to={`/admin/usuarios/${user.id}`}>
                                    Ver cuenta de {user.email}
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
