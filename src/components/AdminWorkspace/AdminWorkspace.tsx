import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAdminWorkspace } from './useAdminWorkspace';
import styles from './AdminWorkspace.module.css';

export default function AdminWorkspace() {
    const { logout } = useAdminWorkspace();
    return (
        <main className={styles.root}>
            <header className={styles.header}>
                <div>
                    <p>nutri.io · ADMINISTRACIÓN</p>
                    <h1>Control de cuentas y soporte</h1>
                </div>
                <div className={styles.actions}>
                    <Link to="/seguridad">Cambiar contraseña</Link>
                    <button
                        type="button"
                        onClick={logout}
                    >
                        Cerrar sesión
                    </button>
                </div>
            </header>
            <nav
                className={styles.navigation}
                aria-label="Secciones de administración"
            >
                <NavLink
                    to="/admin"
                    end
                >
                    Resumen
                </NavLink>
                <NavLink to="/admin/usuarios">Usuarios</NavLink>
                <NavLink to="/admin/soporte">Soporte</NavLink>
                <NavLink to="/admin/bitacora">Bitácora</NavLink>
            </nav>
            <Outlet />
        </main>
    );
}
