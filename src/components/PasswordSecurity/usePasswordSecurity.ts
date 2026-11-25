import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { FormApi, FormState } from 'informed';
import { useNavigate } from 'react-router-dom';
import { isApiMode } from '../../api/config';
import { request } from '../../api/transport';
import { apiRequest } from '../../api/client';
import { ApiError, errorMessage } from '../../api/errors';
import { queryClient } from '../../api/queryClient';
import { endPasswordSession } from '../../auth/sessionClient';
import { useSessionStore } from '../../auth/sessionStore';
export type PasswordMode = 'forgot' | 'reset' | 'change';
export function usePasswordSecurity(mode: PasswordMode) {
    const isAdmin = useSessionStore((state) => state.user?.role === 'ADMIN');
    const apiMode = isApiMode(),
        navigate = useNavigate();
    const formApiRef = useRef<FormApi | null>(null),
        captured = useRef<Record<string, string> | null>(null),
        busy = useRef(false);
    const [token, setToken] = useState(() =>
        mode === 'reset'
            ? new URLSearchParams(window.location.hash.slice(1)).get('token') ||
              ''
            : ''
    );
    const [message, setMessage] = useState(''),
        [done, setDone] = useState(false),
        [uncertain, setUncertain] = useState(false);
    useEffect(() => {
        document.title = `${mode === 'forgot' ? 'Recuperar contraseña' : mode === 'reset' ? 'Restablecer contraseña' : 'Cambiar contraseña'} · nutri.io`;
        if (mode !== 'reset') return;
        // Fragment is never sent to the server. Remove it before any navigation or
        // copy of the current URL; token lives only in this mounted component.
        window.history.replaceState(
            window.history.state,
            '',
            window.location.pathname + window.location.search
        );
        const meta = document.createElement('meta');
        meta.name = 'referrer';
        meta.content = 'no-referrer';
        document.head.append(meta);
        return () => meta.remove();
    }, [mode]);
    const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);
    const validate = (values: Record<string, unknown>) => {
        const errors: Record<string, string> = {};
        if (mode === 'forgot') {
            if (
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                    String(values.email ?? '').trim()
                ) ||
                String(values.email).trim().length > 254
            )
                errors.email = 'Ingresa un correo electrónico válido.';
            return errors;
        }
        if (
            mode === 'change' &&
            (!values.currentPassword ||
                String(values.currentPassword).length > 128)
        )
            errors.currentPassword = 'Ingresa tu contraseña actual.';
        const password = String(values.newPassword ?? '');
        if (password.trim().length < 12 || password.length > 128)
            errors.newPassword =
                'Usa entre 12 y 128 caracteres, sin contar espacios de los extremos para el mínimo.';
        if (values.confirmPassword !== values.newPassword)
            errors.confirmPassword = 'Las contraseñas no coinciden.';
        return errors;
    };
    const mutation = useMutation(
        {
            retry: false,
            mutationFn: async () => {
                const values = captured.current;
                captured.current = null;
                if (!values) throw new Error('Captura no disponible');
                if (mode === 'forgot')
                    return request<{ message: string }>(
                        '/auth/password/forgot',
                        {
                            method: 'POST',
                            body: JSON.stringify({
                                email: values.email.trim().toLowerCase()
                            })
                        }
                    );
                if (mode === 'reset')
                    return request<void>('/auth/password/reset', {
                        method: 'POST',
                        body: JSON.stringify({
                            token,
                            newPassword: values.newPassword
                        })
                    });
                return apiRequest<void>('/auth/password/change', {
                    method: 'POST',
                    body: JSON.stringify({
                        currentPassword: values.currentPassword,
                        newPassword: values.newPassword
                    })
                });
            },
            onSuccess: () => {
                formApiRef.current?.reset();
                setDone(true);
                setToken('');
                if (mode === 'forgot')
                    setMessage(
                        'Si la cuenta existe y está activa, recibirás un enlace para restablecer tu contraseña. Revisa también el correo no deseado.'
                    );
                else {
                    endPasswordSession(
                        'Contraseña actualizada. Todas tus sesiones se cerraron; inicia sesión de nuevo.'
                    );
                    setMessage(
                        'Contraseña actualizada. Inicia sesión de nuevo; no se abre una sesión automáticamente.'
                    );
                }
            },
            onError: (error) => {
                formApiRef.current?.reset();
                if (
                    !(error instanceof ApiError) ||
                    error.status === 0 ||
                    error.status >= 500
                ) {
                    if (mode !== 'forgot') {
                        setUncertain(true);
                        setToken('');
                        const notice =
                            'No pudimos confirmar el resultado. La contraseña puede haberse actualizado. Intenta iniciar sesión o solicita un nuevo enlace; no repetimos el cambio automáticamente.';
                        setMessage(notice);
                        if (mode === 'change') {
                            endPasswordSession(notice);
                            navigate('/login', {
                                replace: true,
                                state: { sessionNotice: notice }
                            });
                        }
                    } else
                        setMessage(
                            error instanceof ApiError && error.status === 503
                                ? errorMessage(error)
                                : 'No pudimos confirmar la solicitud. Si ya llegó un correo, usa su enlace; espera antes de solicitar otro. No repetimos el envío automáticamente.'
                        );
                } else if (mode === 'change' && error.status === 401) {
                    endPasswordSession(
                        'Tu sesión terminó. Inicia sesión de nuevo.'
                    );
                    navigate('/login', { replace: true });
                } else setMessage(errorMessage(error));
            },
            onSettled: () => {
                busy.current = false;
            }
        },
        queryClient
    );
    const submit = ({ values }: FormState) => {
        if (
            busy.current ||
            done ||
            uncertain ||
            !apiMode ||
            (mode === 'reset' && !validToken) ||
            Object.keys(validate(values)).length
        )
            return;
        busy.current = true;
        setMessage('');
        captured.current = Object.fromEntries(
            Object.entries(values).map(([key, value]) => [
                key,
                String(value ?? '')
            ])
        );
        mutation.mutate();
    };
    return {
        workspaceHref: isAdmin ? '/admin' : '/dashboard/pacientes',
        workspaceLabel: isAdmin
            ? 'Volver a administración'
            : 'Volver al espacio clínico',
        formApiRef,
        message,
        done,
        uncertain,
        validToken,
        apiMode,
        pending: mutation.isPending,
        validate,
        submit
    };
}
