import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30000,
            gcTime: 5 * 60000,
            refetchOnWindowFocus: false,
            retry: (count, error) =>
                count < 1 &&
                error instanceof ApiError &&
                (error.status === 0 || error.status >= 500)
        },
        mutations: { retry: false, gcTime: 0 }
    }
});
