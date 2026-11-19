import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { useNavigate } from 'react-router-dom';
import {
    createPatient,
    patientQuery,
    patientsKey,
    updatePatient,
    type ApiPatient,
    type PatientIdentity
} from '../../api/clinical';
import { ApiError, errorMessage } from '../../api/errors';
import { useSessionStore } from '../../auth/sessionStore';
import { refreshSession } from '../../auth/sessionClient';
import {
    identityChanges,
    initialIdentity,
    normalizeIdentity
} from './patientIdentity';
import { consultationsKey } from '../../api/consultations';

export function useApiPatientForm(patient?: ApiPatient) {
    // La versión inicial no se reemplaza por refetch: nunca pisa un borrador abierto.
    const [original] = useState(patient);
    const [initialValues] = useState(() => initialIdentity(patient));
    const [review, setReview] = useState<PatientIdentity | null>(null);
    const [message, setMessage] = useState('');
    const [blocked, setBlocked] = useState(false);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const submitting = useRef(false);
    const mounted = useRef(true);
    const navigate = useNavigate();
    const client = useQueryClient();
    const account = useSessionStore((state) => state.user?.id || '');
    const mutation = useMutation({
        mutationFn: (values: PatientIdentity) =>
            original
                ? updatePatient(
                      original.id,
                      identityChanges(original, values),
                      original.updatedAt
                  )
                : createPatient(values),
        retry: false,
        onSuccess: async (saved) => {
            if (useSessionStore.getState().user?.id !== account) return;
            await client.cancelQueries({
                queryKey: patientQuery(account, saved.id).queryKey
            });
            client.setQueryData(
                patientQuery(account, saved.id).queryKey,
                saved
            );
            await client.invalidateQueries({ queryKey: patientsKey(account) });
            if (original)
                await client.invalidateQueries({
                    queryKey: consultationsKey(account)
                });
            if (mounted.current)
                navigate(`/dashboard/pacientes/${saved.id}`, {
                    replace: true,
                    state: { patientSaved: original ? 'updated' : 'created' }
                });
        },
        onError: async (error) => {
            if (error instanceof ApiError && error.status === 401) {
                try {
                    await refreshSession();
                    setMessage(
                        'Sesión renovada. Tus datos siguen aquí: revisa y pulsa guardar de nuevo. No se repitió el envío.'
                    );
                } catch {
                    setMessage(
                        'No pudimos renovar la sesión. No se repitió el envío.'
                    );
                }
            } else {
                const uncertain =
                    !(error instanceof ApiError) ||
                    error.status === 0 ||
                    error.status >= 500;
                setBlocked(
                    uncertain ||
                        (error instanceof ApiError &&
                            [404, 409].includes(error.status))
                );
                setMessage(
                    uncertain
                        ? 'No pudimos confirmar si el servidor guardó los datos. Para evitar duplicados, no repetiremos el envío. Conservamos el formulario: comprueba el directorio en otra pestaña antes de empezar otro registro.'
                        : errorMessage(error)
                );
            }
        },
        onSettled: () => {
            submitting.current = false;
        }
    });
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    useEffect(() => {
        document.title = `${original ? 'Editar paciente' : 'Registrar paciente'} · nutri.io`;
        headingRef.current?.focus();
    }, [original]);
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (mutation.isPending) event.preventDefault();
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [mutation.isPending]);
    const submit = ({ values }: FormState) => {
        if (mutation.isPending || blocked) return;
        const proposed = normalizeIdentity(values);
        if (
            original &&
            !Object.keys(identityChanges(original, proposed)).length
        ) {
            setMessage('No hay cambios para guardar.');
            return;
        }
        setMessage('');
        setReview(proposed);
    };
    const save = () => {
        if (!review || submitting.current || mutation.isPending || blocked)
            return;
        submitting.current = true;
        setMessage('');
        mutation.mutate(review);
    };
    const closeReview = () => {
        if (!mutation.isPending) setReview(null);
    };
    return {
        original,
        initialValues,
        headingRef,
        review,
        message,
        blocked,
        busy: mutation.isPending,
        submit,
        save,
        closeReview,
        back: original
            ? `/dashboard/pacientes/${original.id}`
            : '/dashboard/pacientes',
        today: new Date().toISOString().slice(0, 10)
    };
}
