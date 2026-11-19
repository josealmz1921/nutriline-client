import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { consultationQuery, patientQuery } from '../../api/clinical';
import { consultationsKey } from '../../api/consultations';
import {
    buildConsultationInput,
    saveCompleteConsultation,
    type CompleteConsultationInput
} from '../../api/assessment';
import { ApiError, errorMessage } from '../../api/errors';
import { useSessionStore } from '../../auth/sessionStore';
import { refreshSession } from '../../auth/sessionClient';
import type { ConsultationReview } from '../ConsultationWizard/consultationModel';

export function useApiConsultationRegistration() {
    const { patientId = '' } = useParams();
    const account = useSessionStore((state) => state.user?.id || '');
    const patient = useQuery(patientQuery(account, patientId));
    const client = useQueryClient();
    const navigate = useNavigate();
    const [message, setMessage] = useState('');
    const [saveState, setSaveState] = useState<
        'idle' | 'uncertain' | 'blocked'
    >('idle');
    const payload = useRef<CompleteConsultationInput | null>(null);
    const busyRef = useRef(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const mutation = useMutation({
        mutationFn: (input: CompleteConsultationInput) =>
            saveCompleteConsultation(patientId, input),
        retry: false,
        onSuccess: async (saved) => {
            if (useSessionStore.getState().user?.id !== account) return;
            client.setQueryData(
                consultationQuery(account, saved.id).queryKey,
                saved
            );
            await client.invalidateQueries({
                queryKey: [
                    ...patientQuery(account, patientId).queryKey,
                    'history'
                ]
            });
            await client.invalidateQueries({
                queryKey: consultationsKey(account)
            });
            if (mounted.current)
                navigate(`/dashboard/consultas/${saved.id}`, {
                    replace: true,
                    state: { consultationSaved: true }
                });
        },
        onError: async (error) => {
            if (error instanceof ApiError && error.status === 401) {
                try {
                    await refreshSession();
                    setMessage(
                        'Sesión renovada. Revisa y confirma de nuevo; no repetimos el envío automáticamente.'
                    );
                } catch {
                    setMessage(
                        'No se pudo renovar la sesión. No se repitió el envío.'
                    );
                }
            } else if (
                !(error instanceof ApiError) ||
                error.status === 0 ||
                error.status >= 500
            ) {
                setSaveState('uncertain');
                setMessage(
                    'La respuesta del servidor es incierta. Conservamos la captura bloqueada: reintenta únicamente el mismo guardado. Su referencia única evita duplicar la consulta; no empieces otra captura para repetirla.'
                );
            } else {
                setSaveState(
                    [404, 409].includes(error.status) ? 'blocked' : 'idle'
                );
                setMessage(errorMessage(error));
            }
        },
        onSettled: () => {
            busyRef.current = false;
        }
    });
    const save = (review: ConsultationReview) => {
        if (busyRef.current || mutation.isPending || saveState === 'blocked')
            return;
        try {
            if (
                !payload.current ||
                (saveState !== 'uncertain' &&
                    payload.current.clientRequestId !== review.clientRequestId)
            )
                payload.current = buildConsultationInput(review);
            busyRef.current = true;
            setMessage('');
            mutation.mutate(payload.current);
        } catch (error) {
            setMessage(errorMessage(error));
        }
    };
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (mutation.isPending || saveState === 'uncertain')
                event.preventDefault();
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [mutation.isPending, saveState]);
    return { patient, save, message, busy: mutation.isPending, saveState };
}
