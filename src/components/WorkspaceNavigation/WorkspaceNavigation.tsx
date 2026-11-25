import {
    LuCalendarDays,
    LuClipboardList,
    LuHouse,
    LuLogOut,
    LuSprout,
    LuUsers,
    LuLifeBuoy
} from 'react-icons/lu';
import styles from './WorkspaceNavigation.module.css';
import { Link, NavLink } from 'react-router-dom';
import { useWorkspaceNavigation } from './useWorkspaceNavigation';

interface Props {
    onNavigate?: () => void;
}

export default function WorkspaceNavigation({ onNavigate }: Props) {
    const { apiMode, name, initials, logout } =
        useWorkspaceNavigation(onNavigate);
    return (
        <div className={styles.container}>
            <Link
                to="/dashboard/inicio"
                onClick={onNavigate}
                className={styles.brand}
            >
                <span>
                    <LuSprout aria-hidden="true" />
                </span>
                nutri.io
            </Link>
            <p className={styles.caption}>ESPACIO CLÍNICO</p>
            <nav
                aria-label="Navegación principal"
                className={styles.navigation}
            >
                <NavLink
                    to="/dashboard/inicio"
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        isActive ? styles.active : styles.link
                    }
                >
                    <LuHouse aria-hidden="true" /> Inicio
                </NavLink>
                <NavLink
                    to="/dashboard/pacientes"
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        isActive ? styles.active : styles.link
                    }
                >
                    <LuUsers aria-hidden="true" /> Pacientes
                </NavLink>
                <NavLink
                    to="/dashboard/consultas"
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        isActive ? styles.active : styles.link
                    }
                >
                    <LuClipboardList aria-hidden="true" /> Consultas
                </NavLink>
                <NavLink
                    to="/dashboard/agenda"
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        isActive ? styles.active : styles.link
                    }
                >
                    <LuCalendarDays aria-hidden="true" /> Agenda
                </NavLink>
            </nav>
            <div className={styles.profile}>
                {apiMode && (
                    <Link
                        to="/dashboard/soporte"
                        onClick={onNavigate}
                        className={styles.exit}
                    >
                        <LuLifeBuoy aria-hidden="true" /> Soporte
                    </Link>
                )}
                <div className={styles.identity}>
                    <span
                        className={styles.avatar}
                        aria-hidden="true"
                    >
                        {initials}
                    </span>
                    <div>
                        <strong>{name}</strong>
                        <span>
                            {apiMode
                                ? 'Sesión autenticada'
                                : 'Perfil de demostración'}
                        </span>
                    </div>
                </div>
                {apiMode && (
                    <Link
                        to="/seguridad"
                        onClick={onNavigate}
                        className={styles.exit}
                    >
                        Cambiar contraseña
                    </Link>
                )}
                {apiMode ? (
                    <button
                        type="button"
                        onClick={logout}
                        className={styles.exit}
                    >
                        <LuLogOut aria-hidden="true" /> Cerrar sesión
                    </button>
                ) : (
                    <Link
                        to="/login"
                        onClick={onNavigate}
                        className={styles.exit}
                    >
                        <LuLogOut aria-hidden="true" /> Volver al login
                    </Link>
                )}
            </div>
        </div>
    );
}
