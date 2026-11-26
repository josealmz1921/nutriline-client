import { Outlet } from 'react-router-dom';
import { LuChevronRight, LuShieldCheck, LuSprout } from 'react-icons/lu';
import AdminNavigation from '../AdminNavigation';
import AdminMobileNavigation from '../AdminMobileNavigation';
import Dialog from '../Dialog';
import { useAdminWorkspace } from './useAdminWorkspace';
import styles from './AdminWorkspace.module.css';

export default function AdminWorkspace() {
    const state = useAdminWorkspace();
    return (
        <div className={styles.layout}>
            <a
                href="#admin-main-content"
                onClick={state.skipToContent}
                className={styles.skipLink}
            >
                Saltar al contenido
            </a>
            <aside className={styles.sidebar}>
                <AdminNavigation
                    email={state.email}
                    onLogout={state.logout}
                />
            </aside>
            <div className={styles.workspace}>
                <header className={styles.header}>
                    <div className={styles.breadcrumb}>
                        <LuSprout aria-hidden="true" />
                        <span>Administración</span>
                        <LuChevronRight aria-hidden="true" />
                        <strong>{state.sectionLabel}</strong>
                    </div>
                    <span className={styles.badge}>
                        <LuShieldCheck aria-hidden="true" />
                        Acceso administrador
                    </span>
                </header>
                <main
                    id="admin-main-content"
                    className={styles.main}
                    tabIndex={-1}
                >
                    <Outlet />
                </main>
                <footer className={styles.footer}>
                    nutri.io · Cuidamos de quienes cuidan
                </footer>
            </div>
            <AdminMobileNavigation
                menuOpen={state.menuOpen}
                onOpenMenu={state.openMenu}
            />
            {state.menuOpen && (
                <Dialog
                    isOpen
                    variant="drawer"
                    stickyClose
                    ariaLabel="Menú de administración"
                    closeLabel="Cerrar menú"
                    onClose={state.closeMenu}
                >
                    <AdminNavigation
                        email={state.email}
                        onNavigate={state.closeMenu}
                        onLogout={state.logout}
                    />
                </Dialog>
            )}
        </div>
    );
}
