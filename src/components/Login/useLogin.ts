import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { isApiMode } from '../../api/config';
import { queryClient } from '../../api/queryClient';
import { errorMessage } from '../../api/errors';
import { loginSession } from '../../auth/sessionClient';
import { useSessionStore } from '../../auth/sessionStore';

export function useLogin() {
    useEffect(() => {
        document.title = 'Iniciar sesión · nutri.io';
    }, []);
    const [showPassword, setShowPassword] = useState(false);
    const location = useLocation();
    const [notice, setNotice] = useState(
        typeof location.state?.sessionNotice === 'string'
            ? location.state.sessionNotice
            : ''
    );
    const navigate = useNavigate();
    const credentials = useRef<{ email: string; password: string } | null>(
        null
    );
    const apiMode = isApiMode();
    const sessionError = useSessionStore((state) => state.error);
    const login = useMutation(
        {
            mutationFn: async () => {
                const captured = credentials.current;
                credentials.current = null;
                if (!captured) throw new Error('Credenciales no capturadas');
                await loginSession(captured.email, captured.password);
            },
            onSuccess: () => {
                if (useSessionStore.getState().user?.role === 'ADMIN') {
                    navigate('/admin', { replace: true });
                    return;
                }
                const from: unknown = location.state?.from;
                navigate(
                    typeof from === 'string' &&
                        from.startsWith('/dashboard/') &&
                        !from.includes('://')
                        ? from
                        : '/dashboard/pacientes',
                    { replace: true }
                );
            },
            onError: (error) => setNotice(errorMessage(error))
        },
        queryClient
    );

    const handleSubmit = ({ values }: FormState) => {
        if (!apiMode) {
            setNotice(
                'Esta es una vista previa. El inicio de sesión aún no está conectado; no se enviaron tus datos.'
            );
            return;
        }
        if (login.isPending) return;
        setNotice('');
        credentials.current = {
            email: String(values.email ?? '')
                .trim()
                .toLowerCase(),
            password: String(values.password ?? '')
        };
        login.mutate();
    };
    const handleRecovery = () => {
        if (apiMode) navigate('/recuperar-contrasena');
        else
            setNotice(
                'La recuperación de contraseña estará disponible cuando conectemos la autenticación.'
            );
    };

    return {
        showPassword,
        notice: notice || (apiMode ? sessionError : ''),
        handleSubmit,
        handleRecovery,
        apiMode,
        busy: login.isPending,
        togglePassword: () => setShowPassword((value) => !value)
    };
}
