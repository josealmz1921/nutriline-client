import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
    acceptSession,
    clearSession,
    useSessionStore
} from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import PasswordSecurity from './PasswordSecurity';
beforeEach(() => {
    clearSession();
    vi.stubEnv('VITE_DATA_SOURCE', 'api');
    window.history.replaceState({}, '', '/');
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
});
const renderMode = (mode: 'forgot' | 'reset' | 'change') =>
    render(
        <MemoryRouter>
            <PasswordSecurity mode={mode} />
        </MemoryRouter>
    );
function fillPasswords() {
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
        target: { value: 'frase segura nueva ficticia' }
    });
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
        target: { value: 'frase segura nueva ficticia' }
    });
}
it('solicitud pública normaliza correo y muestra respuesta genérica sin dar por enviada una cuenta', async () => {
    const mock = vi
        .fn()
        .mockResolvedValue(
            new Response(JSON.stringify({ message: 'Mensaje genérico' }))
        );
    vi.stubGlobal('fetch', mock);
    renderMode('forgot');
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
        target: { value: ' DEMO@EXAMPLE.INVALID ' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar enlace' }));
    expect((await screen.findByRole('status')).textContent).toContain(
        'Si la cuenta existe y está activa'
    );
    expect(JSON.parse(String(mock.mock.calls[0][1].body))).toEqual({
        email: 'demo@example.invalid'
    });
    expect(mock).toHaveBeenCalledOnce();
});
it('el enlace no dispara cambios, elimina fragmento y exige confirmar contraseña', async () => {
    const mock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', mock);
    window.history.replaceState(
        {},
        '',
        '/restablecer-contrasena#token=' + 'A'.repeat(43)
    );
    renderMode('reset');
    expect(window.location.hash).toBe('');
    expect(mock).not.toHaveBeenCalled();
    fillPasswords();
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
        target: { value: 'no coincide' }
    });
    fireEvent.click(
        screen.getByRole('button', {
            name: 'Restablecer contraseña y cerrar sesiones'
        })
    );
    expect(mock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
        target: { value: 'frase segura nueva ficticia' }
    });
    fireEvent.click(
        screen.getByRole('button', {
            name: 'Restablecer contraseña y cerrar sesiones'
        })
    );
    await screen.findByRole('status');
    expect(JSON.parse(String(mock.mock.calls[0][1].body))).toEqual({
        token: 'A'.repeat(43),
        newPassword: 'frase segura nueva ficticia'
    });
    expect(screen.queryByLabelText('Nueva contraseña')).toBeNull();
});
it('enlace ausente no presenta formulario ni envía datos', () => {
    const mock = vi.fn();
    vi.stubGlobal('fetch', mock);
    renderMode('reset');
    expect(screen.getByRole('alert').textContent).toContain('incompleto');
    expect(
        screen.queryByRole('button', {
            name: 'Restablecer contraseña y cerrar sesiones'
        })
    ).toBeNull();
    expect(mock).not.toHaveBeenCalled();
});
it('cambio requiere clave actual, revoca sesión local al éxito y no conserva campos', async () => {
    acceptSession(assessmentGrant);
    const mock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', mock);
    renderMode('change');
    fillPasswords();
    fireEvent.click(
        screen.getByRole('button', {
            name: 'Cambiar contraseña y cerrar sesiones'
        })
    );
    expect(mock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
        target: { value: 'actual-ficticia' }
    });
    fireEvent.click(
        screen.getByRole('button', {
            name: 'Cambiar contraseña y cerrar sesiones'
        })
    );
    await screen.findByRole('status');
    expect(useSessionStore.getState().accessToken).toBeNull();
    expect(JSON.parse(String(mock.mock.calls[0][1].body))).toEqual({
        currentPassword: 'actual-ficticia',
        newPassword: 'frase segura nueva ficticia'
    });
    expect(mock).toHaveBeenCalledOnce();
});
it('una respuesta incierta no reintenta un cambio consumible ni permite reusar el formulario', async () => {
    const mock = vi.fn().mockRejectedValue(new TypeError('Respuesta perdida'));
    vi.stubGlobal('fetch', mock);
    window.history.replaceState(
        {},
        '',
        '/restablecer-contrasena#token=' + 'B'.repeat(43)
    );
    renderMode('reset');
    fillPasswords();
    fireEvent.click(
        screen.getByRole('button', {
            name: 'Restablecer contraseña y cerrar sesiones'
        })
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
        'puede haberse actualizado'
    );
    expect(screen.queryByLabelText('Nueva contraseña')).toBeNull();
    await waitFor(() => expect(mock).toHaveBeenCalledOnce());
});
it('modo demo no simula recuperación ni envía correos', () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'demo');
    const mock = vi.fn();
    vi.stubGlobal('fetch', mock);
    renderMode('forgot');
    expect(screen.getByRole('status').textContent).toContain(
        'requiere el modo API'
    );
    expect(mock).not.toHaveBeenCalled();
});
