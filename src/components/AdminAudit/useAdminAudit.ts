import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { auditQuery } from '../../api/admin';
import { useSessionStore } from '../../auth/sessionStore';
export function useAdminAudit() {
    const [params, setParams] = useSearchParams();
    const page = Math.max(1, Math.min(100000, Number(params.get('page')) || 1));
    const filters = {
        userId: params.get('userId') ?? '',
        action: params.get('action') ?? '',
        from: params.get('from') ?? '',
        to: params.get('to') ?? ''
    };
    const invalid = Boolean(
        filters.from && filters.to && filters.from > filters.to
    );
    const normalized = new URLSearchParams({
        page: String(page),
        pageSize: '10'
    });
    Object.entries(filters).forEach(([key, value]) => {
        if (value) normalized.set(key, value);
    });
    const account = useSessionStore((s) => s.user?.id ?? '');
    const query = useQuery({
        ...auditQuery(account, normalized.toString()),
        enabled: Boolean(account) && !invalid
    });
    return {
        query,
        page,
        filters,
        invalid,
        filterKey: JSON.stringify(filters),
        filter: ({ values }: FormState) => {
            const next = new URLSearchParams();
            Object.keys(filters).forEach((key) => {
                const value = String(values[key] ?? '').trim();
                if (value) next.set(key, value);
            });
            setParams(next);
        },
        setPage: (page: number) => {
            const next = new URLSearchParams(params);
            next.set('page', String(page));
            setParams(next);
        }
    };
}
