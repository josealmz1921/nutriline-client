import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import FullPageLoader from '../FullPageLoader';
import ApiNotice from '../ApiNotice';
import { useAuthGate } from './useAuthGate';

export default function AuthGate({
    children,
    clinical = true
}: {
    children: ReactNode;
    clinical?: boolean;
}) {
    const { session, apiMode } = useAuthGate();
    const location = useLocation();
    if (!apiMode) return children;
    if (
        session.phase === 'idle' ||
        (session.phase === 'restoring' && !session.user)
    )
        return (
            <FullPageLoader message="Comprobando tu sesión de forma segura…" />
        );
    if (
        session.phase === 'error' ||
        session.phase === 'anonymous' ||
        (!session.accessToken && session.phase !== 'restoring')
    )
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location.pathname + location.search,
                    sessionNotice: session.error
                }}
            />
        );
    if (
        clinical &&
        (session.user?.role !== 'NUTRITIONIST' ||
            !session.user.nutritionistProfile)
    )
        return (
            <ApiNotice
                error
                title="Sin acceso clínico"
                message="Esta cuenta no tiene un perfil activo de nutriólogo. El rol administrador no hereda acceso a pacientes."
            />
        );
    return children;
}
