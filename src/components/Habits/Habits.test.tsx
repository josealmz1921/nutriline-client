import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
    waitFor
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Swal from 'sweetalert2';
import Habits from './Habits';
import { selectRecallOption as selectOption } from '../DietaryRecall/recallTestHelpers';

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
afterEach(async () => {
    Swal.close();
    cleanup();
    // SweetAlert restores focus 100 ms after closing. Keep jsdom alive until
    // its callback finishes instead of letting it run after this file's teardown.
    await new Promise<void>((resolve) => window.setTimeout(resolve, 110));
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
describe('Entrevista de hábitos con Informed', () => {
    it('valida filas, convierte unidades, conserva borrador y excluye ausencia sin perderlo', async () => {
        const user = userEvent.setup(),
            complete = vi.fn();
        render(
            <Habits
                weight="70"
                onComplete={complete}
                onBack={vi.fn()}
                onValueChange={vi.fn()}
            />
        );
        await user.click(screen.getByRole('button', { name: 'Continuar' }));
        expect(complete).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(
            screen.getByRole('combobox', { name: 'Disponibilidad de hábitos' })
        );
        await selectOption(
            user,
            'Disponibilidad de hábitos',
            'Capturar entrevista de hábitos'
        );
        await selectOption(
            user,
            'Disponibilidad de actividad física',
            'Registrar actividades del día'
        );
        await user.click(
            screen.getByRole('button', { name: 'Agregar actividad libre' })
        );
        fireEvent.change(screen.getByLabelText('Actividad · 1'), {
            target: { value: 'Yoga Hatha' }
        });
        fireEvent.change(
            screen.getByLabelText('MET (opcional) · Actividad 1'),
            { target: { value: '2.5' } }
        );
        fireEvent.change(
            screen.getByLabelText('Fuente del MET · Actividad 1'),
            { target: { value: 'Referencia histórica de prueba' } }
        );
        await user.click(screen.getByRole('button', { name: 'Continuar' }));
        expect(complete).not.toHaveBeenCalled();
        fireEvent.change(screen.getByLabelText('Duración · Actividad 1'), {
            target: { value: '0,5' }
        });
        await selectOption(user, 'Unidad · Actividad 1', 'Horas');
        fireEvent.change(screen.getByLabelText('Horas de sueño por día'), {
            target: { value: '7' }
        });
        await user.click(
            screen.getByRole('button', { name: 'Revisar hábitos' })
        );
        const dialog = await screen.findByRole('dialog');
        expect(dialog.textContent).toContain('91.88');
        expect(dialog.textContent).toContain('75');
        expect(dialog.textContent).toContain('Yoga Hatha');
        await user.click(
            within(dialog).getByRole('button', { name: 'Volver a hábitos' })
        );
        await user.click(screen.getByRole('button', { name: 'Continuar' }));
        expect(complete).toHaveBeenCalledOnce();
        await selectOption(
            user,
            'Disponibilidad de hábitos',
            'Hábitos no disponibles'
        );
        await user.click(screen.getByRole('button', { name: 'Continuar' }));
        expect(complete.mock.calls[1][0].activities).toEqual([]);
        await selectOption(
            user,
            'Disponibilidad de hábitos',
            'Capturar entrevista de hábitos'
        );
        expect(
            (
                screen.getByLabelText(
                    'Duración · Actividad 1'
                ) as HTMLInputElement
            ).value
        ).toBe('0,5');
        await user.click(
            screen.getByRole('button', { name: 'Quitar actividad 1' })
        );
        const cancel = await screen.findByRole('button', { name: 'Cancelar' });
        await waitFor(() => expect(document.activeElement).toBe(cancel));
        await user.click(cancel);
        expect(screen.getByLabelText('Actividad · 1')).toBeTruthy();
        expect(
            (
                screen.getByLabelText(
                    'Duración · Actividad 1'
                ) as HTMLInputElement
            ).value
        ).toBe('0,5');
        await user.click(
            screen.getByRole('button', { name: 'Quitar actividad 1' })
        );
        await screen.findByRole('button', { name: 'Cancelar' });
        await user.keyboard('{Escape}');
        await waitFor(() =>
            expect(
                screen.queryByRole('button', { name: 'Eliminar actividad' })
            ).toBeNull()
        );
        expect(screen.getByLabelText('Actividad · 1')).toBeTruthy();
        await user.click(
            screen.getByRole('button', { name: 'Quitar actividad 1' })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Eliminar actividad'
            })
        );
        expect(screen.queryByLabelText('Actividad · 1')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Continuar' }));
        expect(complete).toHaveBeenCalledTimes(2);
    }, 15000);
});
