import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router-dom';
import { logoutSession } from '../../auth/sessionClient';
import { useSessionStore } from '../../auth/sessionStore';

export function useAdminWorkspace() {
    const navigate = useNavigate();
    const location = useLocation();
    const [menuLocation, setMenuLocation] = useState<string | null>(null);
    const menuOpen = menuLocation === location.key;
    // Route changes discard the drawer state, including browser back/forward.
    if (menuLocation !== null && menuLocation !== location.key)
        setMenuLocation(null);
    const closeMenu = useCallback(() => setMenuLocation(null), []);
    const email = useSessionStore(
        (state) => state.user?.email ?? 'Cuenta administradora'
    );
    const detail = Boolean(useMatch('/admin/usuarios/:id'));
    const users = Boolean(useMatch('/admin/usuarios/*'));
    const support = Boolean(useMatch('/admin/soporte'));
    const audit = Boolean(useMatch('/admin/bitacora'));
    const sectionLabel = detail
        ? 'Detalle de usuario'
        : users
          ? 'Usuarios'
          : support
            ? 'Soporte'
            : audit
              ? 'Bitácora'
              : 'Inicio';
    useEffect(() => {
        document.title = 'Administración · nutri.io';
    }, []);
    useEffect(() => {
        if (!window.matchMedia) return;
        const desktop = window.matchMedia('(min-width: 1025px)');
        const resized = () => {
            if (desktop.matches) closeMenu();
        };
        desktop.addEventListener('change', resized);
        return () => desktop.removeEventListener('change', resized);
    }, [closeMenu]);
    return {
        email,
        menuOpen,
        closeMenu,
        sectionLabel,
        openMenu: () => setMenuLocation(location.key),
        skipToContent: (event: MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();
            document.getElementById('admin-main-content')?.focus();
        },
        logout: () => {
            closeMenu();
            void logoutSession()
                .then(() => navigate('/login', { replace: true }))
                .catch(() => {});
        }
    };
}
