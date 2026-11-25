import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Swal from 'sweetalert2';
import { confirmRemoval } from './confirmRemoval';

beforeEach(() => {
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({
            matches: false,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn()
        }))
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(
        function (this: HTMLElement) {
            return this.style.display === 'none' ? 0 : 100;
        }
    );
});
afterEach(() => {
    Swal.close();
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it('enfoca cancelar y solo elimina tras confirmación explícita', async () => {
    const controller = new AbortController();
    const cancelled = confirmRemoval(
        '¿Eliminar esta preparación?',
        'Se eliminará su contenido.',
        'Eliminar preparación',
        controller.signal
    );
    const cancel = await screen.findByRole('button', { name: 'Cancelar' });
    await waitFor(() => expect(document.activeElement).toBe(cancel));
    fireEvent.click(cancel);
    expect(await cancelled).toBe(false);
    const confirmed = confirmRemoval(
        '¿Eliminar esta preparación?',
        'Se eliminará su contenido.',
        'Eliminar preparación',
        controller.signal
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Eliminar preparación' })
    );
    expect(await confirmed).toBe(true);
});

it('Escape cancela, no abre alertas duplicadas y abortar evita confirmar', async () => {
    const controller = new AbortController();
    const pending = confirmRemoval(
        '¿Quitar este tiempo de comida?',
        'Se conserva el borrador.',
        'Quitar del menú',
        controller.signal
    );
    await screen.findByRole('button', { name: 'Cancelar' });
    expect(
        await confirmRemoval('Duplicado', '', 'Quitar', controller.signal)
    ).toBe(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(await pending).toBe(false);
    const aborted = confirmRemoval(
        '¿Quitar este tiempo de comida?',
        'Se conserva el borrador.',
        'Quitar del menú',
        controller.signal
    );
    await screen.findByRole('button', { name: 'Cancelar' });
    controller.abort();
    expect(await aborted).toBe(false);
    expect(
        await confirmRemoval('No abrir', '', 'Quitar', controller.signal)
    ).toBe(false);
});
