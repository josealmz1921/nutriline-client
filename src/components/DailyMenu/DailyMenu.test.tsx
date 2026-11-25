import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Swal from 'sweetalert2';
import DailyMenu from './DailyMenu';
import { renderReportPdf } from '../ReportPdfPreview/renderReportPdf';

vi.mock('../ReportPdfPreview/renderReportPdf', () => ({
    renderReportPdf: vi.fn()
}));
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
    vi.mocked(renderReportPdf).mockResolvedValue(
        new Blob(['%PDF-ficticio'], { type: 'application/pdf' })
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:menu-ficticio');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterEach(() => {
    Swal.close();
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.mocked(renderReportPdf).mockReset();
});
const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
    render(
        <DailyMenu
            patient={{
                name: 'Paciente ficticio del menú',
                birthDate: '1994-08-14'
            }}
        />
    );
    await user.click(screen.getByText('Menú diario · Captura y PDF'));
};
const fillMenu = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
        screen.getByRole('button', { name: 'Rellenar campos vacíos' })
    );
    for (const button of screen.queryAllByRole('button', {
        name: / · \d+ alimentos? o preparaci/
    })) {
        if (button.getAttribute('aria-expanded') === 'false')
            await user.click(button);
    }
    for (const button of screen.queryAllByRole('button', {
        name: /^Preparación ficticia del menú ·/
    })) {
        if (button.getAttribute('aria-expanded') === 'false')
            await user.click(button);
    }
};

describe('Captura y PDF del menú', () => {
    it('resume tiempos y alimentos existentes y conserva la captura al contraerlos', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        const meal = screen.getByRole('button', {
            name: 'Desayuno · 1 alimento o preparación'
        });
        expect(meal.getAttribute('aria-expanded')).toBe('false');
        await user.click(meal);
        const preparation = screen.getByRole('button', {
            name: /^Preparación ficticia del menú · Desayuno ·/
        });
        expect(preparation.getAttribute('aria-expanded')).toBe('false');
        await user.click(preparation);
        const row = within(
            screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
        );
        fireEvent.change(row.getByLabelText('Cantidad'), {
            target: { value: '2,5' }
        });
        expect(preparation.textContent).toContain('2,5 porción de ejemplo');
        await user.click(preparation);
        expect(
            row.queryByRole('combobox', { name: 'Alimento o preparación' })
        ).toBeNull();
        await user.click(meal);
        await user.click(meal);
        await user.click(preparation);
        expect((row.getByLabelText('Cantidad') as HTMLInputElement).value).toBe(
            '2,5'
        );
    });
    it('abre los dos niveles cuando la validación detecta un alimento inválido oculto', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        const meal = screen.getByRole('button', {
            name: 'Desayuno · 1 alimento o preparación'
        });
        const preparation = screen.getByRole('button', {
            name: /^Preparación ficticia del menú · Desayuno ·/
        });
        const row = within(
            screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
        );
        fireEvent.change(row.getByLabelText('Cantidad'), {
            target: { value: '0' }
        });
        await user.click(preparation);
        await user.click(meal);
        expect(meal.getAttribute('aria-expanded')).toBe('false');
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        expect(meal.getAttribute('aria-expanded')).toBe('true');
        expect(preparation.getAttribute('aria-expanded')).toBe('true');
        expect(row.getByRole('alert').textContent).toContain(
            'Ingresa una cantidad mayor que cero'
        );
        expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('agrega varios alimentos al mismo tiempo de comida sin sobrescribir los anteriores', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Agregar tiempo de comida' })
        );
        fireEvent.change(screen.getByLabelText('Nombre del tiempo de comida'), {
            target: { value: 'Desayuno' }
        });
        const add = screen.getByRole('button', {
            name: 'Agregar alimento o preparación · Desayuno'
        });
        await user.click(add);
        const first = within(
            screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
        );
        fireEvent.change(first.getByLabelText('Alimento o preparación'), {
            target: { value: 'Huevos' }
        });
        fireEvent.change(first.getByLabelText('Cantidad'), {
            target: { value: '2' }
        });
        await user.click(add);
        const second = within(
            screen.getByRole('group', { name: 'Desayuno · Preparación 2' })
        );
        fireEvent.change(second.getByLabelText('Alimento o preparación'), {
            target: { value: 'Tortillas' }
        });
        fireEvent.change(second.getByLabelText('Cantidad'), {
            target: { value: '3' }
        });
        expect(
            (first.getByLabelText('Alimento o preparación') as HTMLInputElement)
                .value
        ).toBe('Huevos');
        expect(
            (first.getByLabelText('Cantidad') as HTMLInputElement).value
        ).toBe('2');
        expect(
            (
                second.getByLabelText(
                    'Alimento o preparación'
                ) as HTMLInputElement
            ).value
        ).toBe('Tortillas');
        expect(
            (second.getByLabelText('Cantidad') as HTMLInputElement).value
        ).toBe('3');
    });
    it('empieza sin tiempos predeterminados, permite nombres libres y exporta su contenido', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        expect(
            screen.queryByLabelText('Nombre del tiempo de comida')
        ).toBeNull();
        fireEvent.change(screen.getByLabelText('Fecha del menú diario'), {
            target: { value: '2026-11-24' }
        });
        await user.click(
            screen.getByRole('button', { name: 'Agregar tiempo de comida' })
        );
        fireEvent.change(screen.getByLabelText('Nombre del tiempo de comida'), {
            target: { value: 'Después de entrenar' }
        });
        await user.click(
            screen.getByRole('button', {
                name: 'Agregar alimento o preparación · Después de entrenar'
            })
        );
        fireEvent.change(screen.getByLabelText('Alimento o preparación'), {
            target: { value: 'Yogur natural' }
        });
        fireEvent.change(screen.getByLabelText('Cantidad'), {
            target: { value: '150' }
        });
        await user.click(screen.getByRole('combobox', { name: 'Unidad' }));
        await user.click(screen.getByRole('option', { name: 'Gramo (g)' }));
        expect(
            (
                screen.getByRole('switch', {
                    name: 'Agregar indicaciones de preparación'
                }) as HTMLInputElement
            ).checked
        ).toBe(false);
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        expect(dialog.textContent).toContain('Después de entrenar');
        expect(dialog.textContent).toContain('150 g');
        expect(dialog.textContent).not.toContain('Desayuno');
    });
    it('oculta opcionales desmarcados del PDF y recupera su borrador al activarlos', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        const row = () =>
            within(
                screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
            );
        // Las indicaciones existentes se muestran activadas automáticamente.
        const instructions = row().getByRole('switch', {
            name: 'Agregar indicaciones de preparación'
        });
        expect((instructions as HTMLInputElement).checked).toBe(true);
        fireEvent.change(
            row().getByRole('textbox', { name: 'Preparación e indicaciones' }),
            {
                target: { value: 'Indicación exclusiva de prueba' }
            }
        );
        await user.click(
            row().getByRole('switch', { name: 'Agregar sustituciones' })
        );
        fireEvent.change(
            row().getByRole('textbox', { name: 'Sustituciones indicadas' }),
            {
                target: { value: 'Sustitución exclusiva de prueba' }
            }
        );
        await user.click(instructions);
        await user.click(
            row().getByRole('switch', { name: 'Agregar sustituciones' })
        );
        expect(
            row().queryByRole('textbox', { name: 'Preparación e indicaciones' })
        ).toBeNull();
        expect(
            row().queryByRole('textbox', { name: 'Sustituciones indicadas' })
        ).toBeNull();
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        expect(dialog.textContent).not.toContain(
            'Indicación exclusiva de prueba'
        );
        expect(dialog.textContent).not.toContain(
            'Sustitución exclusiva de prueba'
        );
        await user.click(
            within(dialog).getByRole('button', { name: 'Volver a editar menú' })
        );
        await user.click(
            row().getByRole('switch', {
                name: 'Agregar indicaciones de preparación'
            })
        );
        await user.click(
            row().getByRole('switch', { name: 'Agregar sustituciones' })
        );
        expect(
            (
                row().getByRole('textbox', {
                    name: 'Preparación e indicaciones'
                }) as HTMLTextAreaElement
            ).value
        ).toBe('Indicación exclusiva de prueba');
        expect(
            (
                row().getByRole('textbox', {
                    name: 'Sustituciones indicadas'
                }) as HTMLTextAreaElement
            ).value
        ).toBe('Sustitución exclusiva de prueba');
    });
    it('selecciona unidades habituales, conserva unidades personalizadas y las exporta sin convertir', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        const row = () =>
            within(
                screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
            );
        expect(
            (
                row().getByRole('textbox', {
                    name: 'Especifica la unidad'
                }) as HTMLInputElement
            ).value
        ).toBe('porción de ejemplo');
        await user.click(row().getByRole('combobox', { name: 'Unidad' }));
        await user.click(screen.getByRole('option', { name: 'Taza' }));
        expect(
            row().queryByRole('textbox', { name: 'Especifica la unidad' })
        ).toBeNull();
        await user.click(row().getByRole('combobox', { name: 'Unidad' }));
        await user.click(screen.getByRole('option', { name: 'Otra…' }));
        expect(
            (
                row().getByRole('textbox', {
                    name: 'Especifica la unidad'
                }) as HTMLInputElement
            ).value
        ).toBe('porción de ejemplo');
        fireEvent.change(
            row().getByRole('textbox', { name: 'Especifica la unidad' }),
            {
                target: { value: 'medida personalizada' }
            }
        );
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        expect(dialog.textContent).toContain('1 medida personalizada');
    });
    it('no abre un PDF vacío y presenta errores de los datos esenciales', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(
            screen.getByText('Captura una fecha válida para el menú diario.')
        ).toBeTruthy();
        expect(renderReportPdf).not.toHaveBeenCalled();
    });
    it('autollenado no confirma, duplica, sobrescribe ni ignora exclusiones', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Quitar cena del menú' })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú'
            })
        );
        fireEvent.change(
            screen.getByLabelText('Profesional · Nombre mostrado (opcional)'),
            { target: { value: 'Mi captura ficticia' } }
        );
        await fillMenu(user);
        await fillMenu(user);
        expect(
            (
                screen.getByLabelText(
                    'Profesional · Nombre mostrado (opcional)'
                ) as HTMLInputElement
            ).value
        ).toBe('Mi captura ficticia');
        expect(
            screen.getAllByRole('combobox', {
                name: 'Alimento o preparación'
            })
        ).toHaveLength(4);
        expect(screen.queryByRole('dialog')).toBeNull();
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        const download = await within(dialog).findByRole('link', {
            name: 'Descargar PDF'
        });
        expect(download.getAttribute('href')).toBe('blob:menu-ficticio');
        expect(download.getAttribute('download')).toContain('menu-diario');
        expect(
            vi
                .mocked(renderReportPdf)
                .mock.calls[0][0].sections.find(
                    (section) => section.title === 'Cena'
                )?.rows
        ).toEqual([]);
    });
    it('conserva borradores al excluir tiempos y al cerrar el PDF, y refleja cambios al reabrir', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        const breakfast = () =>
            within(
                screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
            );
        fireEvent.change(breakfast().getByLabelText('Alimento o preparación'), {
            target: { value: 'Menú editado ficticio' }
        });
        await user.click(
            screen.getByRole('button', { name: 'Quitar desayuno del menú' })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú'
            })
        );
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        let dialog = await screen.findByRole('dialog');
        await within(dialog).findByRole('link', { name: 'Descargar PDF' });
        expect(dialog.textContent).not.toContain('Menú editado ficticio');
        await user.click(
            within(dialog).getByRole('button', { name: 'Volver a editar menú' })
        );
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:menu-ficticio');
        await user.click(
            screen.getByRole('button', { name: 'Agregar desayuno al menú' })
        );
        expect(
            (
                breakfast().getByLabelText(
                    'Alimento o preparación'
                ) as HTMLInputElement
            ).value
        ).toBe('Menú editado ficticio');
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        dialog = await screen.findByRole('dialog');
        expect(dialog.textContent).toContain('Menú editado ficticio');
        expect(document.querySelectorAll('form form')).toHaveLength(0);
    });
    it('agrega preparaciones y solo elimina después de confirmación', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Agregar tiempo de comida' })
        );
        fireEvent.change(screen.getByLabelText('Nombre del tiempo de comida'), {
            target: { value: 'Desayuno' }
        });
        await user.click(
            screen.getByRole('button', {
                name: 'Agregar alimento o preparación · Desayuno'
            })
        );
        expect(screen.getByLabelText('Cantidad')).toBeTruthy();
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú · Desayuno · Preparación 1'
            })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Cancelar'
            })
        );
        expect(screen.getByLabelText('Cantidad')).toBeTruthy();
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú · Desayuno · Preparación 1'
            })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Eliminar preparación'
            })
        );
        expect(screen.queryByLabelText('Cantidad')).toBeNull();
    });
    it('bloquea filas incompletas y deja de validar un borrador excluido sin borrarlo', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await fillMenu(user);
        const quantity = () =>
            within(
                screen.getByRole('group', { name: 'Desayuno · Preparación 1' })
            ).getByLabelText('Cantidad');
        fireEvent.change(quantity(), {
            target: { value: '0' }
        });
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(
            screen.getByText(
                'Ingresa una cantidad mayor que cero, con punto o coma decimal.'
            )
        ).toBeTruthy();
        await user.click(
            screen.getByRole('button', { name: 'Quitar desayuno del menú' })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú'
            })
        );
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        await user.click(
            within(dialog).getByRole('button', { name: 'Volver a editar menú' })
        );
        await user.click(
            screen.getByRole('button', { name: 'Agregar desayuno al menú' })
        );
        expect((quantity() as HTMLInputElement).value).toBe('0');
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
