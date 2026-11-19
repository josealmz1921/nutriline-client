import { create } from 'zustand';
import { queryClient } from '../api/queryClient';

export interface SessionUser {
    id: string;
    email: string;
    role: 'ADMIN' | 'NUTRITIONIST';
    status: string;
    nutritionistProfile: {
        id: string;
        displayName: string;
        timezone: string;
    } | null;
}
export interface SessionGrant {
    accessToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
    sessionExpiresAt: string;
    user: SessionUser;
}
interface SessionState {
    phase: 'idle' | 'restoring' | 'authenticated' | 'anonymous' | 'error';
    accessToken: string | null;
    user: SessionUser | null;
    sessionExpiresAt: number | null;
    revision: number;
    error: string;
    issue: 'restore' | 'logout' | null;
}
export const useSessionStore = create<SessionState>(() => ({
    phase: 'idle',
    accessToken: null,
    user: null,
    sessionExpiresAt: null,
    revision: 0,
    error: '',
    issue: null
}));
export function clearSession(
    phase: SessionState['phase'] = 'anonymous',
    error = '',
    issue: SessionState['issue'] = null
) {
    queryClient.clear();
    useSessionStore.setState((state) => ({
        phase,
        accessToken: null,
        user: null,
        sessionExpiresAt: null,
        revision: state.revision + 1,
        error,
        issue
    }));
}
export function acceptSession(grant: SessionGrant) {
    const deadline = Date.parse(grant.sessionExpiresAt);
    if (!Number.isFinite(deadline) || deadline <= Date.now()) {
        clearSession('anonymous', 'Tu sesión terminó. Inicia sesión de nuevo.');
        return;
    }
    if (useSessionStore.getState().user?.id !== grant.user.id)
        queryClient.clear();
    useSessionStore.setState({
        phase: 'authenticated',
        accessToken: grant.accessToken,
        user: grant.user,
        sessionExpiresAt: Math.min(deadline, Date.now() + 86400000),
        error: '',
        issue: null
    });
}
