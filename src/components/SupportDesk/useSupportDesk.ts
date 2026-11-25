import { useCallback, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { useSearchParams } from 'react-router-dom';
import { useSessionStore } from '../../auth/sessionStore';
import {
    createTicket,
    supportKey,
    ticketsQuery,
    type CreateTicket
} from '../../api/support';
import { queryClient } from '../../api/queryClient';

export const validateTicket = (values: Record<string, unknown>) => {
    const errors: Record<string, string> = {};
    if (String(values.subject ?? '').trim().length < 3)
        errors.subject = 'Escribe un asunto de al menos 3 caracteres.';
    if (String(values.body ?? '').trim().length < 5)
        errors.body = 'Describe tu duda o error (al menos 5 caracteres).';
    return errors;
};
export function useSupportDesk(
    admin: boolean,
    nutritionistId: string,
    paymentId: string
) {
    const account = useSessionStore((s) => s.user?.id ?? '');
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('');
    const [creating, setCreating] = useState(false);
    const [params, setParams] = useSearchParams();
    const selected = params.get('ticketId') ?? '';
    const setSelected = useCallback(
        (id: string) => {
            setParams((previous) => {
                const next = new URLSearchParams(previous);
                if (id) next.set('ticketId', id);
                else next.delete('ticketId');
                return next;
            });
        },
        [setParams]
    );
    const closeTicket = useCallback(() => setSelected(''), [setSelected]);
    const request = useRef<{ content: string; id: string } | null>(null);
    const list = useQuery(ticketsQuery(account, page, status, nutritionistId));
    const mutation = useMutation({
        mutationFn: (input: CreateTicket) => createTicket(input, admin),
        onError: () => {
            void queryClient.invalidateQueries({
                queryKey: supportKey(account)
            });
        },
        onSuccess: (ticket) => {
            request.current = null;
            setCreating(false);
            setSelected(ticket.id);
            setPage(1);
            void queryClient.invalidateQueries({
                queryKey: supportKey(account)
            });
            void queryClient.invalidateQueries({
                queryKey: ['account', account, 'admin']
            });
        }
    });
    return {
        page,
        setPage,
        list,
        creating,
        selected,
        mutation,
        canCreate:
            list.isSuccess &&
            (admin ? Boolean(nutritionistId) : list.data.meta.activeCount < 3),
        openCreate: () => {
            mutation.reset();
            setCreating(true);
        },
        closeCreate: () => {
            if (!mutation.isPending) setCreating(false);
        },
        selectTicket: setSelected,
        closeTicket,
        filter: ({ values }: FormState) => {
            setStatus(String(values.status ?? ''));
            setPage(1);
        },
        submit: ({ values }: FormState) => {
            if (mutation.isPending) return;
            const content = {
                subject: String(values.subject).trim(),
                category: String(values.category),
                body: String(values.body).trim(),
                ...(admin ? { nutritionistId } : {}),
                ...(paymentId ? { paymentId } : {})
            };
            const serialized = JSON.stringify(content);
            if (request.current?.content !== serialized)
                request.current = {
                    content: serialized,
                    id: crypto.randomUUID()
                };
            mutation.mutate({
                ...content,
                clientRequestId: request.current.id
            });
        }
    };
}
