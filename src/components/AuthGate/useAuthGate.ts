import { useEffect } from 'react';
import { isApiMode } from '../../api/config';
import { useSessionStore } from '../../auth/sessionStore';
import {
    connectSessionChannel,
    expireSession,
    refreshSession
} from '../../auth/sessionClient';

export function useAuthGate() {
    const session = useSessionStore();
    const apiMode = isApiMode();
    useEffect(() => {
        if (!apiMode) return;
        const disconnect = connectSessionChannel();
        if (useSessionStore.getState().phase === 'idle')
            void refreshSession().catch(() => {});
        return disconnect;
    }, [apiMode]);
    useEffect(() => {
        if (!apiMode || !session.user) return;
        const check = () => {
            const current = useSessionStore.getState();
            if (
                current.user &&
                (!current.accessToken ||
                    !current.sessionExpiresAt ||
                    Date.now() >= current.sessionExpiresAt)
            )
                expireSession();
        };
        check();
        const timer = window.setTimeout(
            check,
            Math.max(0, (session.sessionExpiresAt ?? 0) - Date.now())
        );
        window.addEventListener('focus', check);
        document.addEventListener('visibilitychange', check);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('focus', check);
            document.removeEventListener('visibilitychange', check);
        };
    }, [apiMode, session.user, session.accessToken, session.sessionExpiresAt]);
    return { session, apiMode };
}
