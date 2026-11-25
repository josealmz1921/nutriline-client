import { Link, Outlet } from 'react-router-dom';
import { LuChevronRight, LuSprout } from 'react-icons/lu';
import Dialog from '../Dialog';
import WorkspaceNavigation from '../WorkspaceNavigation';
import MobileNavigation from '../MobileNavigation';
import { useWorkspaceLayout } from './useWorkspaceLayout';
import styles from './WorkspaceLayout.module.css';
import { isApiMode } from '../../api/config';

export default function WorkspaceLayout() {
    const {
        menuOpen,
        closeMenu,
        openMenu,
        skipToContent,
        sectionLabel,
        isHome,
        isAgenda,
        isSupport,
        isConsultations,
        isConsultationRecord
    } = useWorkspaceLayout();
    return (
        <div className={styles.layout}>
            <a
                href="#main-content"
                onClick={skipToContent}
                className={styles.skipLink}
            >
                Saltar al contenido
            </a>
            <aside className={styles.sidebar}>
                <WorkspaceNavigation />
            </aside>
            <div className={styles.workspace}>
                <header className={styles.header}>
                    <div className={styles.breadcrumb}>
                        <LuSprout aria-hidden="true" />
                        <span>Espacio clínico</span>
                        <LuChevronRight aria-hidden="true" />
                        {isConsultationRecord ? (
                            <>
                                <Link to="/dashboard/consultas">Consultas</Link>
                                <LuChevronRight aria-hidden="true" />
                                <strong>Detalle</strong>
                            </>
                        ) : sectionLabel ? (
                            <>
                                <Link to="/dashboard/pacientes">Pacientes</Link>
                                <LuChevronRight aria-hidden="true" />
                                <strong>{sectionLabel}</strong>
                            </>
                        ) : (
                            <strong>
                                {isSupport
                                    ? 'Soporte'
                                    : isHome
                                      ? 'Inicio'
                                      : isAgenda
                                        ? 'Agenda'
                                        : isConsultations
                                          ? 'Consultas'
                                          : 'Pacientes'}
                            </strong>
                        )}
                    </div>
                    <span className={styles.demoBadge}>
                        {isApiMode()
                            ? 'API · Entorno de desarrollo'
                            : 'Vista de demostración'}
                    </span>
                </header>
                <main
                    id="main-content"
                    className={styles.main}
                    tabIndex={-1}
                >
                    <Outlet />
                </main>
                <footer className={styles.footer}>
                    nutri.io · Gestión nutricional con propósito
                </footer>
            </div>
            <MobileNavigation
                menuOpen={menuOpen}
                onOpenMenu={openMenu}
            />
            {menuOpen && (
                <Dialog
                    isOpen
                    onClose={closeMenu}
                    ariaLabel="Menú de navegación"
                    variant="drawer"
                    stickyClose
                    closeLabel="Cerrar menú"
                >
                    <WorkspaceNavigation onNavigate={closeMenu} />
                </Dialog>
            )}
        </div>
    );
}
