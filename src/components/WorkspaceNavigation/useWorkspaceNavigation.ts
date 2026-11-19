import { useNavigate } from 'react-router-dom';
import { isApiMode } from '../../api/config';
import { useSessionStore } from '../../auth/sessionStore';
import { logoutSession } from '../../auth/sessionClient';

export function useWorkspaceNavigation(onNavigate?: () => void) {
    const apiMode = isApiMode();
    const user = useSessionStore((state) => state.user);
    const navigate = useNavigate();
    const logout = () => {
        onNavigate?.();
        void logoutSession()
            .then(() => navigate('/login', { replace: true }))
            .catch(() => {});
    };
    const name = apiMode
        ? user?.nutritionistProfile?.displayName ||
          user?.email ||
          'Cuenta autenticada'
        : 'Dra. Elena Ramos';
    return {
        apiMode,
        name,
        initials: apiMode
            ? name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join('')
                  .toUpperCase()
            : 'ER',
        logout
    };
}
