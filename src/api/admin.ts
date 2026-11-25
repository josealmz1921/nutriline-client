import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';
import type { Page } from './support';

export interface AdminSummary {
    users: number;
    blockedUsers: number;
    nutritionists: number;
    activeTickets: number;
}
export interface AdminUser {
    id: string;
    email: string;
    role: string;
    status: 'ACTIVE' | 'INACTIVE';
    createdAt: string;
    nutritionistProfile: { id: string; displayName: string } | null;
}
export interface AuditEvent {
    id: string;
    actorId: string;
    userId: string;
    actorEmail: string;
    userEmail: string;
    action: string;
    reason: string | null;
    createdAt: string;
    ticketId: string | null;
}
export const auditActions = [
    { value: 'BLOCKED', label: 'Cuenta bloqueada' },
    { value: 'UNBLOCKED', label: 'Cuenta desbloqueada' },
    { value: 'CREATED', label: 'Ticket creado' },
    { value: 'UPDATED', label: 'Ticket actualizado' },
    { value: 'REPLIED', label: 'Respuesta enviada' }
];
export const usersQuery = (account: string, page: number, search: string) =>
    queryOptions({
        queryKey: ['account', account, 'admin', 'users', page, search],
        queryFn: ({ signal }) =>
            apiRequest<Page<AdminUser>>(
                `/admin/users?page=${page}&pageSize=10&search=${encodeURIComponent(search)}`,
                { signal }
            ),
        enabled: Boolean(account)
    });
export const userQuery = (account: string, id: string) =>
    queryOptions({
        queryKey: ['account', account, 'admin', 'user', id],
        queryFn: ({ signal }) =>
            apiRequest<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, {
                signal
            }),
        enabled: Boolean(account && id)
    });
export const setAccountStatus = (user: AdminUser, reason: string) =>
    apiRequest<AdminUser>(
        `/admin/users/${encodeURIComponent(user.id)}/status`,
        {
            method: 'PATCH',
            body: JSON.stringify({
                expectedStatus: user.status,
                status: user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                reason
            })
        }
    );
export const auditQuery = (account: string, params: string) =>
    queryOptions({
        queryKey: ['account', account, 'admin', 'audit', params],
        queryFn: ({ signal }) =>
            apiRequest<Page<AuditEvent>>(`/admin/audit?${params}`, { signal }),
        enabled: Boolean(account)
    });
export interface AdminNutritionist {
    id: string;
    displayName: string;
    user: { email: string; status: string };
    subscription: {
        planCode: string;
        status: string;
        startsAt: string;
        endsAt: string | null;
    } | null;
    _count: { billingPayments: number; supportTickets: number };
}
export interface AdminPayment {
    id: string;
    nutritionistId: string;
    provider: string;
    externalId: string;
    amountMinor: number;
    currency: string;
    status: string;
    createdAt: string;
    paidAt: string | null;
    nutritionist: { displayName: string };
}
export const billingStatuses = [
    { value: 'PENDING', label: 'Pendiente' },
    { value: 'SUCCEEDED', label: 'Pagado' },
    { value: 'FAILED', label: 'Fallido' },
    { value: 'CANCELLED', label: 'Cancelado' },
    { value: 'PARTIALLY_REFUNDED', label: 'Reembolso parcial' },
    { value: 'REFUNDED', label: 'Reembolsado' }
];
export interface PaymentFilters {
    provider: string;
    status: string;
    from: string;
    to: string;
}
export const summaryQuery = (account: string) =>
    queryOptions({
        queryKey: ['account', account, 'admin', 'summary'],
        queryFn: ({ signal }) =>
            apiRequest<AdminSummary>('/admin/summary', { signal }),
        enabled: Boolean(account)
    });
export const nutritionistsQuery = (
    account: string,
    page: number,
    search: string
) =>
    queryOptions({
        queryKey: ['account', account, 'admin', 'nutritionists', page, search],
        queryFn: ({ signal }) =>
            apiRequest<Page<AdminNutritionist>>(
                `/admin/nutritionists?page=${page}&pageSize=10&search=${encodeURIComponent(search)}`,
                { signal }
            ),
        enabled: Boolean(account)
    });
export const paymentsQuery = (
    account: string,
    page: number,
    nutritionistId: string,
    filters: PaymentFilters
) =>
    queryOptions({
        queryKey: [
            'account',
            account,
            'admin',
            'payments',
            page,
            nutritionistId,
            filters
        ],
        queryFn: ({ signal }) => {
            const params = new URLSearchParams({
                page: String(page),
                pageSize: '10',
                ...(nutritionistId ? { nutritionistId } : {})
            });
            Object.entries(filters).forEach(([key, value]) => {
                if (value) params.set(key, value);
            });
            return apiRequest<Page<AdminPayment>>(`/admin/payments?${params}`, {
                signal
            });
        },
        enabled:
            Boolean(account) &&
            !(filters.from && filters.to && filters.from > filters.to)
    });
