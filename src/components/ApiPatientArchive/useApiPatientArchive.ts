import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../../auth/sessionStore';
import { refreshSession } from '../../auth/sessionClient';
import { ApiError, errorMessage } from '../../api/errors';
import { apiRequest } from '../../api/client';
import {
    archivePatient,
    archiveResponse,
    reactivatePatient
} from '../../api/patientArchive';
import { patientQuery, patientsKey, type ApiPatient } from '../../api/clinical';
import { consultationsKey } from '../../api/consultations';
import { appointmentsKey } from '../../api/appointments';

export function useApiPatientArchive(patient: ApiPatient) {
    const account = useSessionStore((state) => state.user?.id || '');
    const revision = useSessionStore((state) => state.revision);
    const client = useQueryClient();
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<'idle' | 'uncertain' | 'blocked'>('idle');
    const [message, setMessage] = useState('');
    const [confirmed, setConfirmed] = useState<'archive' | 'reactivate' | null>(
        null
    );
    const [target, setTarget] = useState<{
        patient: ApiPatient;
        action: 'archive' | 'reactivate';
    } | null>(null);
    const busy = useRef(false),
        mounted = useRef(true);
    const requestSession = useRef<{ account: string; revision: number } | null>(
        null
    );
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const sameSession = () => {
        const session = useSessionStore.getState();
        const expected = requestSession.current ?? { account, revision };
        return (
            session.user?.id === expected.account &&
            session.revision === expected.revision
        );
    };
    const apply = async (saved: ApiPatient) => {
        if (!sameSession()) return;
        const key = patientQuery(account, patient.id).queryKey;
        const lists = [
            patientsKey(account),
            consultationsKey(account),
            appointmentsKey(account),
            ['account', account, 'dashboard']
        ];
        await Promise.all([
            client.cancelQueries({ queryKey: key, exact: true }),
            ...lists.map((queryKey) => client.cancelQueries({ queryKey }))
        ]);
        if (!sameSession()) return;
        client.setQueryData(key, saved);
        if (mounted.current) {
            setConfirmed(target!.action);
            setOpen(false);
            setMode('idle');
            setMessage('');
        }
        await Promise.all(
            lists.map((queryKey) => client.invalidateQueries({ queryKey }))
        );
    };
    const mutation = useMutation({
        mutationFn: async (operation: 'write' | 'check') =>
            operation === 'write'
                ? target!.action === 'archive'
                    ? archivePatient(patient.id)
                    : reactivatePatient(patient.id, target!.patient.updatedAt)
                : archiveResponse(
                      await apiRequest<unknown>(
                          `/patients/${encodeURIComponent(patient.id)}`
                      ),
                      patient.id
                  ),
        retry: false,
        onSuccess: async (saved) => {
            if (!sameSession()) return;
            if (Boolean(saved.archivedAt) === (target!.action === 'archive'))
                await apply(saved);
            else if (mounted.current) {
                setMode('uncertain');
                setMessage(
                    target!.action === 'archive'
                        ? 'La lectura aún muestra al paciente activo. El envío anterior podría seguir en proceso; no confirma que haya fallado. Puedes comprobar otra vez o repetir el archivo del mismo paciente.'
                        : 'La lectura aún muestra al paciente archivado. El envío anterior podría seguir en proceso; no confirma que haya fallado. Puedes comprobar otra vez o repetir la misma reactivación.'
                );
            }
        },
        onError: async (error, operation) => {
            if (!mounted.current || !sameSession()) return;
            if (error instanceof ApiError && error.status === 401) {
                try {
                    await refreshSession();
                    if (mounted.current && sameSession())
                        setMessage(
                            'Sesión renovada. Confirma de nuevo; no repetimos la operación automáticamente.'
                        );
                } catch {
                    if (mounted.current)
                        setMessage(
                            'La sesión terminó. No se repitió la operación.'
                        );
                }
            } else if (
                operation === 'check' ||
                !(error instanceof ApiError) ||
                error.status === 0 ||
                error.status >= 500
            ) {
                setMode('uncertain');
                setMessage(
                    'No pudimos confirmar el estado del paciente. No se repetirá automáticamente. Comprueba el estado o repite únicamente la misma operación de este paciente; es idempotente.'
                );
            } else {
                setMode(
                    [403, 404, 409].includes(error.status) ? 'blocked' : 'idle'
                );
                setMessage(errorMessage(error));
            }
        },
        onSettled: () => {
            busy.current = false;
        }
    });
    const run = (operation: 'write' | 'check') => {
        if (
            !open ||
            !target ||
            busy.current ||
            mode === 'blocked' ||
            !sameSession()
        )
            return;
        requestSession.current = { account, revision };
        busy.current = true;
        setMessage('');
        mutation.mutate(operation);
    };
    const close = useCallback(() => {
        if (!busy.current && mode !== 'uncertain') {
            setOpen(false);
            setMessage('');
            setMode('idle');
        }
    }, [mode]);
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (mutation.isPending || mode === 'uncertain')
                event.preventDefault();
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [mutation.isPending, mode]);
    return {
        open,
        mode,
        message,
        confirmed,
        pending: mutation.isPending,
        target,
        show: () => {
            if (!busy.current && mode !== 'uncertain') {
                setTarget({
                    patient: structuredClone(patient),
                    action: patient.archivedAt ? 'reactivate' : 'archive'
                });
                setOpen(true);
                setMessage('');
                setMode('idle');
            }
        },
        close,
        confirm: () => run('write'),
        check: () => run('check')
    };
}
