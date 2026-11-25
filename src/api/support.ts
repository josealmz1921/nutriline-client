import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';

export const ticketStatuses = [
    { value: 'OPEN', label: 'Abierto' },
    { value: 'IN_PROGRESS', label: 'En atención' },
    { value: 'WAITING_REPLY', label: 'Esperando respuesta' },
    { value: 'RESOLVED', label: 'Resuelto' },
    { value: 'CLOSED', label: 'Cerrado' }
] as const;
export const ticketCategories = [
    { value: 'ERROR', label: 'Error' },
    { value: 'QUESTION', label: 'Duda' },
    { value: 'PAYMENT', label: 'Pago' }
];
export const ticketPriorities = [
    { value: 'NORMAL', label: 'Normal' },
    { value: 'HIGH', label: 'Alta' },
    { value: 'URGENT', label: 'Urgente' }
];
export const statusLabel = (value: string) =>
    ticketStatuses.find((item) => item.value === value)?.label ?? value;
export const isActiveTicket = (status: string) =>
    ['OPEN', 'IN_PROGRESS', 'WAITING_REPLY'].includes(status);
export interface Page<T> {
    data: T[];
    meta: { page: number; pageSize: number; total: number };
}
export interface SupportTicket {
    id: string;
    nutritionistId: string;
    subject: string;
    category: string;
    status: string;
    priority: string;
    version: number;
    assignedToId: string | null;
    paymentId: string | null;
    createdAt: string;
    updatedAt: string;
    nutritionist: { id: string; displayName: string; user: { email: string } };
    assignedTo: { id: string; email: string; role: string } | null;
}
export interface TicketPage extends Page<SupportTicket> {
    meta: Page<SupportTicket>['meta'] & {
        activeCount: number;
        activeLimit: number | null;
    };
}
export interface SupportMessage {
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; email: string; role: string };
}
export interface SupportEvent {
    id: string;
    action: string;
    details: unknown;
    createdAt: string;
    actor: { email: string; role: string };
}
export interface CreateTicket {
    clientRequestId: string;
    subject: string;
    category: string;
    body: string;
    nutritionistId?: string;
    paymentId?: string;
}
export const supportKey = (account: string) =>
    ['account', account, 'support'] as const;
export const ticketsQuery = (
    account: string,
    page: number,
    status: string,
    nutritionistId = ''
) =>
    queryOptions({
        queryKey: [
            ...supportKey(account),
            'list',
            page,
            status,
            nutritionistId
        ],
        queryFn: ({ signal }) =>
            apiRequest<TicketPage>(
                `/support/tickets?page=${page}&pageSize=10${status ? `&status=${encodeURIComponent(status)}` : ''}${nutritionistId ? `&nutritionistId=${encodeURIComponent(nutritionistId)}` : ''}`,
                { signal }
            ),
        enabled: Boolean(account)
    });
export const ticketQuery = (account: string, id: string) =>
    queryOptions({
        queryKey: [...supportKey(account), 'ticket', id],
        queryFn: ({ signal }) =>
            apiRequest<SupportTicket>(
                `/support/tickets/${encodeURIComponent(id)}`,
                { signal }
            ),
        enabled: Boolean(account && id)
    });
export const messagesQuery = (account: string, id: string, page: number) =>
    queryOptions({
        queryKey: [...supportKey(account), 'messages', id, page],
        queryFn: ({ signal }) =>
            apiRequest<Page<SupportMessage>>(
                `/support/tickets/${encodeURIComponent(id)}/messages?page=${page}&pageSize=10`,
                { signal }
            ),
        enabled: Boolean(account && id)
    });
export const eventsQuery = (account: string, id: string, page: number) =>
    queryOptions({
        queryKey: [...supportKey(account), 'events', id, page],
        queryFn: ({ signal }) =>
            apiRequest<Page<SupportEvent>>(
                `/support/tickets/${encodeURIComponent(id)}/events?page=${page}&pageSize=10`,
                { signal }
            ),
        enabled: Boolean(account && id)
    });
export const createTicket = (input: CreateTicket, admin: boolean) =>
    apiRequest<SupportTicket>(
        admin ? '/admin/support/tickets' : '/support/tickets',
        { method: 'POST', body: JSON.stringify(input) }
    );
export const replyToTicket = (
    id: string,
    input: { clientRequestId: string; body: string }
) =>
    apiRequest(`/support/tickets/${encodeURIComponent(id)}/messages`, {
        method: 'POST',
        body: JSON.stringify(input)
    });
export const changeTicket = (
    id: string,
    input: {
        expectedVersion: number;
        status?: string;
        priority?: string;
        assignedToId?: string | null;
    },
    admin: boolean
) =>
    apiRequest<SupportTicket>(
        `/support/tickets/${encodeURIComponent(id)}${admin ? '' : '/close'}`,
        {
            method: admin ? 'PATCH' : 'POST',
            body: JSON.stringify(
                admin ? input : { expectedVersion: input.expectedVersion }
            )
        }
    );
