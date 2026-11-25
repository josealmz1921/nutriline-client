import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutSession } from '../../auth/sessionClient';

export function useAdminWorkspace() {
    const navigate = useNavigate();
    useEffect(() => {
        document.title = 'Administración · nutri.io';
    }, []);
    return {
        logout: () => {
            void logoutSession()
                .then(() => navigate('/login', { replace: true }))
                .catch(() => {});
        }
    };
}
