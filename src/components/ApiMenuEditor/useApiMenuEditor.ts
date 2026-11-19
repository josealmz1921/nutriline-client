import { createRef, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ArrayFieldApi, FormApi, FormState } from 'informed';
import type { ApiPatient } from '../../api/clinical';
import {
    captureMenu,
    menusKey,
    menuQuery,
    saveMenu,
    type MenuInput,
    type SavedMenu
} from '../../api/menus';
import { useSessionStore } from '../../auth/sessionStore';
import { refreshSession } from '../../auth/sessionClient';
import { ApiError, errorMessage } from '../../api/errors';
import {
    emptyMenu,
    menuMeals,
    type MenuMealId,
    type MenuData
} from '../DailyMenu/menuModel';
import { confirmDiscard } from '../Dialog/confirmDiscard';

export function useApiMenuEditor(
    patient: ApiPatient,
    saved: SavedMenu | undefined,
    onSaved: (value: SavedMenu) => void,
    onClose: () => void
) {
    const account = useSessionStore((state) => state.user?.id || '');
    const client = useQueryClient();
    const [initial] = useState(() => ({
        patient: structuredClone(patient),
        saved: saved ? structuredClone(saved) : undefined
    }));
    const [initialValues] = useState(() => ({
        menu: initial.saved?.menu ?? emptyMenu()
    }));
    const formApiRef = useRef<FormApi | null>(null);
    const [arrayRefs] = useState(
        () =>
            Object.fromEntries(
                menuMeals.map((meal) => [meal.id, createRef<ArrayFieldApi>()])
            ) as Record<MenuMealId, { current: ArrayFieldApi | null }>
    );
    const [review, setReview] = useState<MenuData | null>(null);
    const [message, setMessage] = useState('');
    const [mode, setMode] = useState<'idle' | 'uncertain' | 'blocked'>('idle');
    const payload = useRef<MenuInput | null>(null);
    const busy = useRef(false);
    const mounted = useRef(true);
    const closeRequest = useRef<AbortController | null>(null);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            closeRequest.current?.abort();
        };
    }, []);
    const mutation = useMutation({
        mutationFn: (input: MenuInput) =>
            saveMenu(initial.patient.id, input, initial.saved?.id),
        retry: false,
        onSuccess: (result) => {
            if (useSessionStore.getState().user?.id !== account) return;
            client.setQueryData(
                menuQuery(account, result.id, result.revision).queryKey,
                result
            );
            void client.invalidateQueries({
                queryKey: menusKey(account, initial.patient.id)
            });
            void client.invalidateQueries({
                queryKey: ['account', account, 'menu', result.id]
            });
            if (mounted.current) onSaved(result);
        },
        onError: async (error) => {
            if (!mounted.current) return;
            if (error instanceof ApiError && error.status === 401) {
                try {
                    await refreshSession();
                    setMessage(
                        'Sesión renovada. Confirma de nuevo; el envío no se repitió automáticamente.'
                    );
                } catch {
                    setMessage('La sesión terminó. No se repitió el envío.');
                }
            } else if (
                !(error instanceof ApiError) ||
                error.status === 0 ||
                error.status >= 500
            ) {
                setMode('uncertain');
                setMessage(
                    'Respuesta incierta. La captura está bloqueada: reintenta solo el mismo guardado, sin crear otro menú. La referencia única evita duplicados.'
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
    const handleSubmit = ({ values }: FormState) => {
        if (
            patient.archivedAt ||
            busy.current ||
            closeRequest.current ||
            mode !== 'idle'
        )
            return;
        try {
            setReview(captureMenu(values.menu));
            payload.current = null;
            setMessage('');
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : 'No se pudo revisar el menú.'
            );
        }
    };
    const save = () => {
        if (
            !review ||
            busy.current ||
            closeRequest.current ||
            mode === 'blocked' ||
            (patient.archivedAt && mode !== 'uncertain')
        )
            return;
        payload.current ??= {
            schemaVersion: 1,
            clientRequestId: crypto.randomUUID(),
            patientUpdatedAt: initial.patient.updatedAt,
            menu: review,
            ...(initial.saved
                ? { expectedRevision: initial.saved.revision }
                : {})
        };
        busy.current = true;
        setMessage('');
        mutation.mutate(payload.current);
    };
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, []);
    const close = async () => {
        if (busy.current || mode === 'uncertain' || closeRequest.current)
            return;
        const controller = new AbortController(),
            revision = useSessionStore.getState().revision;
        closeRequest.current = controller;
        try {
            const discard = await confirmDiscard(
                '¿Salir del editor?',
                'La captura sin guardar se descartará. Esta acción no elimina menús guardados.',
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
    const fillDevRows = () => {
        if (
            !import.meta.env.DEV ||
            patient.archivedAt ||
            review ||
            busy.current ||
            mode !== 'idle'
        )
            return 0;
        const api = formApiRef.current;
        let count = 0;
        for (const { id, label } of menuMeals) {
            const rows = api?.getValue(`menu.meals.${id}.preparations`);
            if (
                api?.getValue(`menu.meals.${id}.status`) === 'included' &&
                (rows == null || (Array.isArray(rows) && rows.length === 0)) &&
                arrayRefs[id].current
            ) {
                arrayRefs[id].current.addWithInitialValue({
                    name: `Preparación ficticia del menú · ${label}`,
                    quantity: '1',
                    unit: 'porción de ejemplo',
                    instructions: 'Ejemplo de interfaz, no indicación clínica.',
                    substitutions: ''
                });
                count++;
            }
        }
        return count;
    };
    return {
        initialValues,
        formApiRef,
        arrayRefs,
        fillDevRows,
        review,
        message,
        mode,
        pending: mutation.isPending,
        handleSubmit,
        save,
        close,
        edit: () => {
            if (!busy.current && mode === 'idle') {
                setReview(null);
                payload.current = null;
            }
        }
    };
}
