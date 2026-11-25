import { useCallback, useRef, useState } from 'react';
import type { FormApi, FormState } from 'informed';
import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '../../api/queryClient';
import {
    changeTicket,
    eventsQuery,
    messagesQuery,
    replyToTicket,
    supportKey,
    ticketQuery
} from '../../api/support';
import { useSessionStore } from '../../auth/sessionStore';

export const validateReply = (values: Record<string, unknown>) =>
    String(values.body ?? '').trim() ? {} : { body: 'Escribe una respuesta.' };

export function useTicketConversation(
    id: string,
    admin: boolean,
    onClose: () => void
) {
    const account = useSessionStore((s) => s.user?.id ?? '');
    const [page, setPage] = useState(1);
    const [eventPage, setEventPage] = useState(1);
    const formApi = useRef<FormApi | null>(null);
    const request = useRef<{ body: string; id: string } | null>(null);
    const detail = useQuery(ticketQuery(account, id));
    const messages = useQuery({
        ...messagesQuery(account, id, page),
        enabled: detail.isSuccess
    });
    const events = useQuery({
        ...eventsQuery(account, id, eventPage),
        enabled: detail.isSuccess
    });
    const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: supportKey(account) });
        void queryClient.invalidateQueries({
            queryKey: ['account', account, 'admin']
        });
    };
    const reply = useMutation({
        mutationFn: (input: { body: string; clientRequestId: string }) =>
            replyToTicket(id, input),
        onSuccess: () => {
            request.current = null;
            formApi.current?.reset();
            refresh();
        }
    });
    const update = useMutation({
        mutationFn: (changes: {
            expectedVersion: number;
            status?: string;
            priority?: string;
            assignedToId?: string | null;
        }) => changeTicket(id, changes, admin),
        onSuccess: refresh,
        onError: refresh
    });
    const closeDialog = useCallback(() => {
        if (!reply.isPending && !update.isPending) onClose();
    }, [reply.isPending, update.isPending, onClose]);
    const change = (changes: {
        status?: string;
        priority?: string;
        assignedToId?: string | null;
    }) => {
        if (detail.data && !update.isPending)
            update.mutate({ expectedVersion: detail.data.version, ...changes });
    };
    return {
        account,
        detail,
        messages,
        events,
        page,
        setPage,
        eventPage,
        setEventPage,
        formApi,
        reply,
        update,
        submitReply: ({ values }: FormState) => {
            if (reply.isPending) return;
            const body = String(values.body ?? '').trim();
            if (!body) return;
            if (request.current?.body !== body)
                request.current = { body, id: crypto.randomUUID() };
            reply.mutate({ body, clientRequestId: request.current.id });
        },
        submitChanges: ({ values }: FormState) =>
            change({
                status: String(values.status),
                priority: String(values.priority)
            }),
        closeTicket: () => change({ status: 'CLOSED' }),
        assignToMe: () => change({ assignedToId: account }),
        unassign: () => change({ assignedToId: null }),
        closeDialog
    };
}
