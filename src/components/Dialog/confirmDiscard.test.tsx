import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Swal from 'sweetalert2';
import Dialog from './Dialog';
import { confirmDiscard } from './confirmDiscard';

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

it('usa SweetAlert2, enfoca cancelar y conserva el diálogo padre al cancelar o pulsar Escape', async () => {
    const close = vi.fn(),
        controller = new AbortController();
    render(
        <Dialog
            isOpen
            onClose={close}
            ariaLabel="Editor de prueba"
        >
            <button type="button">Editar</button>
        </Dialog>
    );
    const result = confirmDiscard(
        '¿Salir del editor?',
        'La captura se descartará.',
        controller.signal
    );
    const cancel = await screen.findByRole('button', {
        name: 'Seguir editando'
    });
    await waitFor(() => expect(document.activeElement).toBe(cancel));
    fireEvent.mouseDown(cancel);
    fireEvent.click(cancel);
    expect(await result).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(
        screen.getByRole('dialog', { name: 'Editor de prueba' })
    ).toBeTruthy();
    const escape = confirmDiscard(
        '¿Salir del editor?',
        'La captura se descartará.',
        controller.signal
    );
    await screen.findByRole('button', { name: 'Seguir editando' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(await escape).toBe(false);
    expect(close).not.toHaveBeenCalled();
});

it('solo confirma con la acción explícita de salir y se puede abortar al desmontar', async () => {
    const controller = new AbortController();
    const result = confirmDiscard(
        '¿Salir sin guardar?',
        'La captura se descartará.',
        controller.signal
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Salir sin guardar' })
    );
    expect(await result).toBe(true);
    const aborted = confirmDiscard(
        '¿Salir sin guardar?',
        'La captura se descartará.',
        controller.signal
    );
    await screen.findByRole('button', { name: 'Salir sin guardar' });
    controller.abort();
    expect(await aborted).toBe(false);
});
