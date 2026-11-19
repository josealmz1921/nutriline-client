import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SavedConsultationPdf from './SavedConsultationPdf';
import { savedConsultationFixture } from './savedConsultationTestFixtures';
import { renderReportPdf } from '../ReportPdfPreview/renderReportPdf';

vi.mock('../ReportPdfPreview/renderReportPdf', () => ({
    renderReportPdf: vi.fn()
}));
const generate = vi.mocked(renderReportPdf);
beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:saved-consultation');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    generate.mockResolvedValue(
        new Blob(['%PDF-ficticio'], { type: 'application/pdf' })
    );
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    generate.mockReset();
});

it('solo genera al solicitarlo, comparte un Blob y no envía peticiones', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<SavedConsultationPdf consultation={savedConsultationFixture()} />);
    expect(generate).not.toHaveBeenCalled();
    fireEvent.click(
        screen.getByRole('button', { name: 'Ver PDF de consulta guardada' })
    );
    const download = await screen.findByRole('link', { name: 'Descargar PDF' });
    expect(download.getAttribute('download')).toBe(
        'nutriline-consulta-synthetic-consultation.pdf'
    );
    expect(download.getAttribute('href')).toBe('blob:saved-consultation');
    expect(
        screen
            .getByTitle('PDF · Reporte de consulta guardada')
            .getAttribute('src')
    ).toBe(download.getAttribute('href'));
    expect(
        screen
            .getByRole('link', { name: 'Abrir PDF en otra pestaña' })
            .getAttribute('href')
    ).toBe(download.getAttribute('href'));
    expect(screen.getByText('COPIA LOCAL · CONSULTA GUARDADA')).toBeTruthy();
    expect(
        screen.queryByText('BORRADOR · DATOS FICTICIOS · SIN GUARDAR')
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(
        screen.getByRole('button', { name: 'Volver a consulta guardada' })
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:saved-consultation');
});
it('error de generación no implica perder la consulta y reintenta la misma instantánea', async () => {
    generate.mockRejectedValueOnce(new Error('Error ficticio'));
    const consultation = savedConsultationFixture();
    render(<SavedConsultationPdf consultation={consultation} />);
    fireEvent.click(
        screen.getByRole('button', { name: 'Ver PDF de consulta guardada' })
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
        'La consulta sigue guardada'
    );
    const first = generate.mock.calls[0][0];
    consultation.notes =
        'Edición posterior que no debe cambiar la copia abierta';
    fireEvent.click(
        screen.getByRole('button', { name: 'Reintentar generación' })
    );
    await screen.findByRole('link', { name: 'Descargar PDF' });
    expect(generate.mock.calls[1][0]).toBe(first);
    expect(JSON.stringify(first)).not.toContain('Edición posterior');
});
it('no genera un PDF parcial ante un motor desconocido o durante actualización', async () => {
    const c = savedConsultationFixture();
    c.assessment!.serverCalculations!.engineVersion = 'future-2';
    const { rerender } = render(
        <SavedConsultationPdf
            consultation={c}
            updating
        />
    );
    expect(
        (
            screen.getByRole('button', {
                name: 'Ver PDF de consulta guardada'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    rerender(<SavedConsultationPdf consultation={c} />);
    fireEvent.click(
        screen.getByRole('button', { name: 'Ver PDF de consulta guardada' })
    );
    expect(screen.getByRole('alert').textContent).toContain(
        'versión del motor'
    );
    expect(generate).not.toHaveBeenCalled();
});
it('descarta generaciones tardías al cerrar y libera el documento al desmontar', async () => {
    let finish!: (blob: Blob) => void;
    generate.mockReturnValueOnce(
        new Promise((resolve) => {
            finish = resolve;
        })
    );
    const { unmount } = render(
        <SavedConsultationPdf consultation={savedConsultationFixture()} />
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Ver PDF de consulta guardada' })
    );
    await waitFor(() => expect(generate).toHaveBeenCalledOnce());
    fireEvent.click(
        screen.getByRole('button', { name: 'Volver a consulta guardada' })
    );
    await act(async () => {
        finish(new Blob(['%PDF']));
        await Promise.resolve();
    });
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    fireEvent.click(
        screen.getByRole('button', { name: 'Ver PDF de consulta guardada' })
    );
    await screen.findByRole('link', { name: 'Descargar PDF' });
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:saved-consultation');
});
