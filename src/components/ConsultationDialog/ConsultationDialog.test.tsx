import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import { assessmentGrant } from '../ApiConsultationRegistration/assessmentTestHelpers';
import { savedConsultationFixture } from '../SavedConsultationPdf/savedConsultationTestFixtures';
import ConsultationDialog from './ConsultationDialog';

vi.mock('../ReportPdfPreview', () => ({
    default: () => <p>Vista PDF de prueba</p>
}));
beforeEach(() => {
    queryClient.clear();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    queryClient.clear();
    clearSession();
    vi.unstubAllGlobals();
});
const open = (close = vi.fn()) => {
    const consultation = savedConsultationFixture();
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify(consultation)))
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ConsultationDialog
                    id={consultation.id}
                    onClose={close}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    return close;
};
it('ofrece las secciones guardadas contraídas y conserva su contenido al abrir y cerrar', async () => {
    const user = userEvent.setup();
    open();
    const dialog = screen.getByRole('dialog', {
        name: 'Detalle de consulta guardada'
    });
    await within(dialog).findByRole('button', { name: 'Antropometría' });
    for (const name of [
        'Signos y síntomas referidos',
        'Antropometría',
        'Bioquímica',
        'Recordatorio de 24 horas',
        'Hábitos y actividad física',
        'Notas'
    ]) {
        const trigger = within(dialog).getByRole('button', { name });
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        const panel = document.getElementById(
            trigger.getAttribute('aria-controls')!
        )!;
        const content = panel.textContent;
        await user.click(trigger);
        expect(panel.hidden).toBe(false);
        await user.click(trigger);
        expect(panel.hidden).toBe(true);
        expect(panel.textContent).toBe(content);
    }
    expect(
        within(dialog)
            .getByRole('button', { name: 'Motivo de la consulta' })
            .getAttribute('aria-expanded')
    ).toBe('true');
});
it('Escape en el PDF cierra solo el diálogo superior y mantiene la consulta abierta', async () => {
    const user = userEvent.setup();
    const close = open();
    const pdf = await screen.findByRole('button', {
        name: 'Ver PDF de consulta guardada'
    });
    await user.click(pdf);
    expect(
        await screen.findByRole('dialog', { name: 'PDF de consulta guardada' })
    ).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(
        screen.queryByRole('dialog', { name: 'PDF de consulta guardada' })
    ).toBeNull();
    expect(
        screen.getByRole('dialog', { name: 'Detalle de consulta guardada' })
    ).toBeTruthy();
    expect(close).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(pdf);
    await user.keyboard('{Escape}');
    expect(close).toHaveBeenCalledOnce();
});
it('mantiene visible el error de carga y permite cerrar la consulta', async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(JSON.stringify({ message: 'No encontrada' }), {
                    status: 404
                })
        )
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ConsultationDialog
                    id="inexistente"
                    onClose={close}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    expect(
        await screen.findByText('No pudimos cargar la consulta')
    ).toBeTruthy();
    expect(
        screen.queryByRole('button', { name: 'Cerrar consulta' })
    ).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Cerrar formulario' }));
    expect(close).toHaveBeenCalledOnce();
});
