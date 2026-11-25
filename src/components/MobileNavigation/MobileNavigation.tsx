import { NavLink } from 'react-router-dom';
import {
    LuUsers,
    LuClipboardList,
    LuSprout,
    LuCalendarDays,
    LuMenu
} from 'react-icons/lu';
import styles from './MobileNavigation.module.css';

export default function MobileNavigation({
    menuOpen,
    onOpenMenu
}: {
    menuOpen: boolean;
    onOpenMenu: () => void;
}) {
    return (
        <nav
            className={styles.root}
            aria-label="Navegación móvil"
        >
            <NavLink
                to="/dashboard/pacientes"
                className={styles.item}
            >
                <LuUsers aria-hidden="true" />
                <span>Pacientes</span>
            </NavLink>
            <NavLink
                to="/dashboard/consultas"
                className={styles.item}
            >
                <LuClipboardList aria-hidden="true" />
                <span>Consultas</span>
            </NavLink>
            <NavLink
                to="/dashboard/inicio"
                className={styles.home}
                aria-label="Inicio"
            >
                <span className={styles.logo}>
                    <LuSprout aria-hidden="true" />
                </span>
            </NavLink>
            <NavLink
                to="/dashboard/agenda"
                className={styles.item}
            >
                <LuCalendarDays aria-hidden="true" />
                <span>Agenda</span>
            </NavLink>
            <button
                type="button"
                className={styles.item}
                onClick={onOpenMenu}
                aria-label="Abrir menú"
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
            >
                <LuMenu aria-hidden="true" />
                <span>Menú</span>
            </button>
        </nav>
    );
}
