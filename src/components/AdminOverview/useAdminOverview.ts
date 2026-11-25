import { useQuery } from '@tanstack/react-query';
import { summaryQuery } from '../../api/admin';
import { useSessionStore } from '../../auth/sessionStore';
export function useAdminOverview() {
    return useQuery(summaryQuery(useSessionStore((s) => s.user?.id ?? '')));
}
