import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';

export interface CatalogFood {
    id: string;
    name: string;
    quantity: string;
    fraction: string;
    unit: string;
    group: string;
    usableReference: boolean;
}
export interface FoodSearchResult {
    data: CatalogFood[];
    meta: {
        total: number;
        page: number;
        pageSize: number;
        catalogVersion: string;
        warning: string;
    };
}
export const foodsQuery = (account: string, q: string, page: number) =>
    queryOptions({
        queryKey: ['account', account, 'foods', q, page],
        queryFn: ({ signal }) =>
            apiRequest<FoodSearchResult>(
                `/foods?q=${encodeURIComponent(q)}&page=${page}&pageSize=10`,
                { signal }
            ),
        enabled: Boolean(account && q.length >= 2)
    });
