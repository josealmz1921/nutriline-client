import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardQuery } from '../../api/dashboard';
import { useSessionStore } from '../../auth/sessionStore';

export function useApiWorkspaceHome() {
    const account = useSessionStore((state) => state.user?.id || '');
    const name = useSessionStore(
        (state) => state.user?.nutritionistProfile?.displayName || ''
    );
    const query = useQuery(dashboardQuery(account));
    useEffect(() => {
        document.title = 'Inicio · nutri.io';
    }, []);
    return {
        query,
        name,
        refresh: () => {
            void query.refetch();
        },
        formatDate: (value: string) =>
            new Intl.DateTimeFormat('es-MX', {
                dateStyle: 'medium',
                timeStyle: 'short'
            }).format(new Date(value)),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
    };
}
