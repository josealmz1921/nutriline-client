import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import type { FormState } from 'informed';
import { usersQuery } from '../../api/admin';
import { useSessionStore } from '../../auth/sessionStore';
export function useAdminUsers() {
    const [params, setParams] = useSearchParams();
    const page = Math.max(1, Math.min(100000, Number(params.get('page')) || 1));
    const search = params.get('search') ?? '';
    const query = useQuery(
        usersQuery(
            useSessionStore((s) => s.user?.id ?? ''),
            page,
            search
        )
    );
    return {
        query,
        page,
        search,
        searchUsers: ({ values }: FormState) =>
            setParams({
                search: String(values.search ?? '').trim(),
                page: '1'
            }),
        setPage: (page: number) => setParams({ search, page: String(page) })
    };
}
