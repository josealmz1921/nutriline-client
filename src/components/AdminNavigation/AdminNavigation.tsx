import { Link, NavLink } from 'react-router-dom';
import {
    LuHouse,
    LuUsers,
    LuLifeBuoy,
    LuHistory,
    LuSprout,
    LuLogOut,
    LuKeyRound,
    LuShieldCheck
} from 'react-icons/lu';
import styles from './AdminNavigation.module.css';

export default function AdminNavigation({
    email,
    onNavigate,
    onLogout
}: {
    email: string;
    onNavigate?: () => void;
    onLogout: () => void;
}) {
    return (
        <div className={styles.container}>
            <Link
                to="/admin"
                className={styles.brand}
                onClick={onNavigate}
                aria-label="nutri.io · Inicio de administración"
            >
                <span>
                    <LuSprout aria-hidden="true" />
                </span>
                nutri.io
            </Link>
            <p className={styles.caption}>ADMINISTRACIÓN</p>
            <nav
                className={styles.navigation}
                aria-label="Navegación administrativa"
            >
                <NavLink
                    to="/admin"
                    end
                    className={styles.link}
                    onClick={onNavigate}
                >
                    <LuHouse aria-hidden="true" />
                    Inicio
                </NavLink>
                <NavLink
                    to="/admin/usuarios"
                    className={styles.link}
                    onClick={onNavigate}
                >
                    <LuUsers aria-hidden="true" />
                    Usuarios
                </NavLink>
                <NavLink
                    to="/admin/soporte"
                    className={styles.link}
                    onClick={onNavigate}
                >
                    <LuLifeBuoy aria-hidden="true" />
                    Soporte
                </NavLink>
                <NavLink
                    to="/admin/bitacora"
                    className={styles.link}
                    onClick={onNavigate}
                >
                    <LuHistory aria-hidden="true" />
                    Bitácora
                </NavLink>
            </nav>
            <div className={styles.note}>
                <LuShieldCheck aria-hidden="true" />
                <p>
                    Un espacio para cuidar las cuentas y acompañar a tu
                    comunidad.
                </p>
            </div>
            <div className={styles.profile}>
                <div className={styles.identity}>
                    <span className={styles.avatar}>
                        <LuShieldCheck aria-hidden="true" />
                    </span>
                    <div>
                        <strong>Administrador</strong>
                        <span title={email}>{email}</span>
                    </div>
                </div>
                <Link
                    to="/seguridad"
                    className={styles.accountAction}
                    onClick={onNavigate}
                >
                    <LuKeyRound aria-hidden="true" />
                    Cambiar contraseña
                </Link>
                <button
                    type="button"
                    className={styles.accountAction}
                    onClick={onLogout}
                >
                    <LuLogOut aria-hidden="true" />
                    Cerrar sesión
                </button>
            </div>
        </div>
    );
}
