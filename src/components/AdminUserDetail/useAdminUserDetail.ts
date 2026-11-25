import { useEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import type { FormApi, FormState } from 'informed';
import { useSessionStore } from '../../auth/sessionStore';
import { setAccountStatus, userQuery, type AdminUser } from '../../api/admin';
import { queryClient } from '../../api/queryClient';
import { confirmRemoval } from '../Dialog/confirmRemoval';

export const validateReason = (values: Record<string, unknown>) =>
    String(values.reason ?? '').trim().length >= 5
        ? {}
        : { reason: 'Explica el motivo (al menos 5 caracteres).' };
export function useAdminUserDetail() {
    const { id = '' } = useParams();
    const account = useSessionStore((s) => s.user?.id ?? '');
    const query = useQuery(userQuery(account, id));
    const dialog = useRef<AbortController | null>(null);
    const busy = useRef(false);
    const formApi = useRef<FormApi | null>(null);
    useEffect(
        () => () => {
            dialog.current?.abort();
        },
        [id]
    );
    const refresh = () => {
        void queryClient.invalidateQueries({
            queryKey: ['account', account, 'admin']
        });
    };
    const mutation = useMutation({
        mutationFn: ({ user, reason }: { user: AdminUser; reason: string }) =>
            setAccountStatus(user, reason),
        onSuccess: () => {
            formApi.current?.reset();
            refresh();
        },
        onError: refresh
    });
    return {
        query,
        mutation,
        formApi,
        canManage: query.data?.role !== 'ADMIN' && query.data?.id !== account,
        submit: async ({ values }: FormState) => {
            if (busy.current || mutation.isPending || !query.data) return;
            const user = query.data;
            const reason = String(values.reason ?? '').trim();
            if (reason.length < 5) return;
            busy.current = true;
            const controller = new AbortController();
            dialog.current = controller;
            try {
                const blocking = user.status === 'ACTIVE';
                const confirmed = await confirmRemoval(
                    blocking
                        ? '¿Bloquear esta cuenta?'
                        : '¿Desbloquear esta cuenta?',
                    blocking
                        ? `${user.email} no podrá acceder y se cerrarán sus sesiones. Motivo: ${reason}`
                        : `${user.email} podrá iniciar una nueva sesión. Motivo: ${reason}`,
                    blocking ? 'Bloquear cuenta' : 'Desbloquear cuenta',
                    controller.signal
                );
                if (confirmed && !controller.signal.aborted)
                    mutation.mutate({ user, reason });
            } finally {
                busy.current = false;
                dialog.current = null;
            }
        }
    };
}
