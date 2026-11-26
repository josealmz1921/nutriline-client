import { NavLink } from 'react-router-dom';
import {
    LuUsers,
    LuLifeBuoy,
    LuSprout,
    LuHistory,
    LuMenu
} from 'react-icons/lu';
import styles from './AdminMobileNavigation.module.css';

export default function AdminMobileNavigation({
    menuOpen,
    onOpenMenu
}: {
    menuOpen: boolean;
    onOpenMenu: () => void;
}) {
    return (
        <nav
            className={styles.root}
            aria-label="Navegación móvil administrativa"
        >
            <NavLink
                to="/admin/usuarios"
                className={styles.item}
            >
                <LuUsers aria-hidden="true" />
                <span>Usuarios</span>
            </NavLink>
            <NavLink
                to="/admin/soporte"
                className={styles.item}
            >
                <LuLifeBuoy aria-hidden="true" />
                <span>Soporte</span>
            </NavLink>
            <NavLink
                to="/admin"
                end
                className={styles.home}
                aria-label="Inicio"
            >
                <span className={styles.logo}>
                    <LuSprout aria-hidden="true" />
                </span>
            </NavLink>
            <NavLink
                to="/admin/bitacora"
                className={styles.item}
            >
                <LuHistory aria-hidden="true" />
                <span>Bitácora</span>
            </NavLink>
            <button
                type="button"
                className={styles.item}
                onClick={onOpenMenu}
                aria-label="Abrir menú de administración"
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
            >
                <LuMenu aria-hidden="true" />
                <span>Menú</span>
            </button>
        </nav>
    );
}
