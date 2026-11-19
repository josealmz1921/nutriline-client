import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DailyMenu from './DailyMenu';
import { selectRecallOption } from '../DietaryRecall/recallTestHelpers';
import { renderReportPdf } from '../ReportPdfPreview/renderReportPdf';

vi.mock('../ReportPdfPreview/renderReportPdf', () => ({
    renderReportPdf: vi.fn()
}));
beforeEach(() => {
    vi.mocked(renderReportPdf).mockResolvedValue(
        new Blob(['%PDF-ficticio'], { type: 'application/pdf' })
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:menu-ficticio');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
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

describe('Captura y PDF del menú', () => {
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
        await selectRecallOption(
            user,
            'Incluir en menú · Cena',
            'No incluido en este menú'
        );
        fireEvent.change(
            screen.getByLabelText('Profesional · Nombre mostrado (opcional)'),
            { target: { value: 'Mi captura ficticia' } }
        );
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        expect(
            (
                screen.getByLabelText(
                    'Profesional · Nombre mostrado (opcional)'
                ) as HTMLInputElement
            ).value
        ).toBe('Mi captura ficticia');
        expect(
            screen.getAllByRole('textbox', {
                name: /Preparación o alimento del menú/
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
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        const nameLabel =
            'Preparación o alimento del menú · Desayuno · Preparación 1';
        fireEvent.change(screen.getByLabelText(nameLabel), {
            target: { value: 'Menú editado ficticio' }
        });
        await selectRecallOption(
            user,
            'Incluir en menú · Desayuno',
            'No incluido en este menú'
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
        await selectRecallOption(
            user,
            'Incluir en menú · Desayuno',
            'Incluir en el menú'
        );
        expect(
            (screen.getByLabelText(nameLabel) as HTMLInputElement).value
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
        await selectRecallOption(
            user,
            'Incluir en menú · Desayuno',
            'Incluir en el menú'
        );
        await user.click(
            screen.getByRole('button', { name: 'Agregar al menú · Desayuno' })
        );
        expect(
            screen.getByLabelText(
                'Cantidad del menú · Desayuno · Preparación 1'
            )
        ).toBeTruthy();
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú · Desayuno · Preparación 1'
            })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Conservar preparación del menú'
            })
        );
        expect(
            screen.getByLabelText(
                'Cantidad del menú · Desayuno · Preparación 1'
            )
        ).toBeTruthy();
        await user.click(
            screen.getByRole('button', {
                name: 'Quitar del menú · Desayuno · Preparación 1'
            })
        );
        await user.click(
            screen.getByRole('button', {
                name: 'Confirmar eliminación del menú'
            })
        );
        expect(
            screen.queryByLabelText(
                'Cantidad del menú · Desayuno · Preparación 1'
            )
        ).toBeNull();
    });
    it('bloquea filas incompletas y deja de validar un borrador excluido sin borrarlo', async () => {
        const user = userEvent.setup();
        await openMenu(user);
        await user.click(
            screen.getByRole('button', { name: 'Rellenar campos vacíos' })
        );
        const label = 'Cantidad del menú · Desayuno · Preparación 1';
        fireEvent.change(screen.getByLabelText(label), {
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
        await selectRecallOption(
            user,
            'Incluir en menú · Desayuno',
            'No incluido en este menú'
        );
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        const dialog = await screen.findByRole('dialog');
        await user.click(
            within(dialog).getByRole('button', { name: 'Volver a editar menú' })
        );
        await selectRecallOption(
            user,
            'Incluir en menú · Desayuno',
            'Incluir en el menú'
        );
        expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe(
            '0'
        );
        await user.click(
            screen.getByRole('button', { name: 'Revisar PDF del menú diario' })
        );
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
