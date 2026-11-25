import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';

export interface CatalogActivity {
    id: string;
    name: string;
    met: string;
    category: string;
}
export interface ActivitySearchResult {
    data: CatalogActivity[];
    meta: {
        total: number;
        page: number;
        pageSize: number;
        catalogVersion: string;
        warning: string;
    };
}
export const activitiesQuery = (account: string, q: string) =>
    queryOptions({
        queryKey: ['account', account, 'activities', q],
        queryFn: ({ signal }) =>
            apiRequest<ActivitySearchResult>(
                `/activities?q=${encodeURIComponent(q)}&page=1&pageSize=10`,
                { signal }
            ),
        enabled: Boolean(account && q.length >= 2 && q.length <= 100)
    });
