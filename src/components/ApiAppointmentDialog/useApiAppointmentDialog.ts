import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../../auth/sessionStore';
import { refreshSession } from '../../auth/sessionClient';
import { ApiError, errorMessage } from '../../api/errors';
import {
    appointmentQuery,
    writeAppointment,
    type ApiAppointment,
    type AppointmentInput,
    type AppointmentOperation
} from '../../api/appointments';
import type { AppointmentStatus } from '../Agenda/agendaModel';
import { confirmDiscard } from '../Dialog/confirmDiscard';

export function useApiAppointmentDialog(
    id: string | undefined,
    onApplied: (row: ApiAppointment) => void,
    onClose: () => void
) {
    const account = useSessionStore((state) => state.user?.id || '');
    const client = useQueryClient(),
        detail = useQuery(appointmentQuery(account, id || ''));
    const [editing, setEditing] = useState(!id),
        [pending, setPending] = useState<AppointmentInput | null>(null);
    const [mode, setMode] = useState<'idle' | 'uncertain' | 'blocked'>('idle'),
        [message, setMessage] = useState('');
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const tick = () => setNow(Date.now());
        const timer = window.setInterval(tick, 30000);
        window.addEventListener('focus', tick);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('focus', tick);
        };
    }, []);
    const payload = useRef<
            (AppointmentInput & { clientRequestId: string }) | null
        >(null),
        busy = useRef(false),
        mounted = useRef(true);
    const closeRequest = useRef<AbortController | null>(null);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            closeRequest.current?.abort();
        };
    }, []);
    const mutation = useMutation({
        mutationFn: ({
            operation,
            input
        }: {
            operation: AppointmentOperation;
            input: AppointmentInput & { clientRequestId: string };
        }) => writeAppointment(operation, input, id),
        retry: false,
        onSuccess: (row) => {
            if (useSessionStore.getState().user?.id !== account) return;
            client.setQueryData(
                appointmentQuery(account, row.id).queryKey,
                row
            );
            if (mounted.current) onApplied(row);
        },
        onError: async (error) => {
            if (!mounted.current) return;
            if (error instanceof ApiError && error.status === 401) {
                try {
                    await refreshSession();
                    setMessage(
                        'Sesión renovada. Confirma de nuevo; no repetimos el envío automáticamente.'
                    );
                } catch {
                    setMessage('La sesión terminó; no se repitió el envío.');
                }
            } else if (
                !(error instanceof ApiError) ||
                error.status === 0 ||
                error.status >= 500
            ) {
                setMode('uncertain');
                setMessage(
                    'Respuesta incierta: se conserva el envío bloqueado. Reintenta solo la misma operación con la misma referencia; no crees otra cita para repetirla.'
                );
            } else {
                setMode([404, 409].includes(error.status) ? 'blocked' : 'idle');
                setMessage(errorMessage(error));
            }
        },
        onSettled: () => {
            busy.current = false;
        }
    });
    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => {
            if (editing || pending || mutation.isPending) e.preventDefault();
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [editing, pending, mutation.isPending]);
    const review = (input: AppointmentInput) => {
        if (busy.current || closeRequest.current || mode !== 'idle') return;
        setPending(structuredClone(input));
        payload.current = null;
        setMessage('');
    };
    const save = () => {
        if (
            !pending ||
            busy.current ||
            closeRequest.current ||
            mode === 'blocked'
        )
            return;
        payload.current ??= {
            ...pending,
            clientRequestId: crypto.randomUUID()
        };
        busy.current = true;
        setMessage('');
        mutation.mutate({
            operation: !id
                ? 'create'
                : 'status' in pending
                  ? 'status'
                  : 'reschedule',
            input: payload.current
        });
    };
    const close = async () => {
        if (busy.current || mode === 'uncertain' || closeRequest.current)
            return;
        if (!editing && !pending) {
            onClose();
            return;
        }
        const controller = new AbortController(),
            revision = useSessionStore.getState().revision;
        closeRequest.current = controller;
        try {
            const discard = await confirmDiscard(
                '¿Salir sin guardar?',
                'La captura local se descartará. Las citas guardadas no se modificarán.',
                controller.signal
            );
            if (
                discard &&
                mounted.current &&
                !busy.current &&
                useSessionStore.getState().revision === revision
            )
                onClose();
        } finally {
            closeRequest.current = null;
        }
    };
    const requestStatus = (status: Exclude<AppointmentStatus, 'scheduled'>) => {
        if (detail.data)
            review({ status, expectedVersion: detail.data.version });
    };
    const back = () => {
        if (!busy.current && mode === 'idle') {
            setPending(null);
            payload.current = null;
        }
    };
    return {
        detail,
        editing,
        pending,
        message,
        mode,
        canMarkAttendance: Boolean(
            detail.data && Date.parse(detail.data.startsAt) <= now
        ),
        busy: mutation.isPending,
        review,
        save,
        close,
        requestStatus,
        back,
        edit: () => setEditing(true)
    };
}
