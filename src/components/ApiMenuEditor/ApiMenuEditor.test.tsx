import {
    act,
    cleanup,
    fireEvent,
    render,
    renderHook,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import {
    assessmentGrant,
    assessmentPatient
} from '../ApiConsultationRegistration/assessmentTestHelpers';
import { savedMenuFixture } from '../ApiMenus/menuTestFixtures';
import ApiMenuEditor from './ApiMenuEditor';
import { useApiMenuEditor } from './useApiMenuEditor';
import * as confirmations from '../Dialog/confirmDiscard';
import { captureMenu } from '../../api/menus';
beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});
const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

it('la salida espera confirmación, evita aperturas duplicadas y cancelar conserva la captura sin escribir', async () => {
    let finish!: (value: boolean) => void;
    const ask = vi.spyOn(confirmations, 'confirmDiscard').mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const close = vi.fn(),
        fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const { result } = renderHook(
        () =>
            useApiMenuEditor(
                assessmentPatient,
                savedMenuFixture(),
                vi.fn(),
                close
            ),
        { wrapper }
    );
    let request!: Promise<void>;
    act(() => {
        request = result.current.close();
        void result.current.close();
    });
    expect(ask).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
    await act(async () => {
        finish(false);
        await request;
    });
    expect(close).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
    ask.mockResolvedValueOnce(true);
    await act(async () => {
        await result.current.close();
    });
    expect(close).toHaveBeenCalledOnce();
    expect(fetcher).not.toHaveBeenCalled();
});

it('desmontar aborta la confirmación y una respuesta tardía no cierra otra vista', async () => {
    let finish!: (value: boolean) => void;
    const ask = vi.spyOn(confirmations, 'confirmDiscard').mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const close = vi.fn();
    const { result, unmount } = renderHook(
        () => useApiMenuEditor(assessmentPatient, undefined, vi.fn(), close),
        { wrapper }
    );
    let request!: Promise<void>;
    act(() => {
        request = result.current.close();
    });
    const signal = ask.mock.calls[0][2];
    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => {
        finish(true);
        await request;
    });
    expect(close).not.toHaveBeenCalled();
});

it('revisar no envía; confirmar guarda una nueva revisión con captura completa y sin R24', async () => {
    const saved = savedMenuFixture(),
        onSaved = vi.fn();
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(
                JSON.stringify({ ...saved, revision: 2, currentRevision: 2 })
            )
        );
    vi.stubGlobal('fetch', fetchMock);
    render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={saved}
            onSaved={onSaved}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    await screen.findByRole('button', { name: 'Confirmar y guardar menú' });
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(
        screen.getByRole('button', { name: 'Confirmar y guardar menú' })
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
        string,
        RequestInit
    ];
    const input = JSON.parse(String(init.body));
    expect(url).toContain('/menus/synthetic-menu');
    expect(init.method).toBe('PATCH');
    expect(input.expectedRevision).toBe(1);
    expect(input.menu).toEqual(captureMenu(saved.menu));
    expect(input.schemaVersion).toBe(3);
    expect(input.patientUpdatedAt).toBe(assessmentPatient.updatedAt);
    expect(input).not.toHaveProperty('assessment');
    expect(input).not.toHaveProperty('recall');
});
it('respuesta perdida bloquea edición y permite solo el mismo payload idempotente', async () => {
    const saved = savedMenuFixture(),
        writes: string[] = [],
        onSaved = vi.fn();
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: unknown, init: RequestInit) => {
            writes.push(String(init.body));
            if (writes.length === 1) throw new TypeError('Respuesta perdida');
            return new Response(
                JSON.stringify({ ...saved, revision: 2, currentRevision: 2 })
            );
        })
    );
    render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={saved}
            onSaved={onSaved}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Confirmar y guardar menú' })
    );
    const retry = await screen.findByRole('button', {
        name: 'Reintentar el mismo guardado'
    });
    expect(
        (
            screen.getByRole('button', {
                name: 'Volver a editar'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(
        (
            screen.getByRole('button', {
                name: 'Salir del editor'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    fireEvent.click(retry);
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(writes).toHaveLength(2);
    expect(writes[0]).toBe(writes[1]);
});
it('conflicto conserva captura, no sobrescribe y no reintenta automáticamente', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
        new Response(
            JSON.stringify({
                error: { message: 'El menú cambió en otra pestaña' }
            }),
            { status: 409 }
        )
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={savedMenuFixture()}
            onSaved={vi.fn()}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Confirmar y guardar menú' })
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
        'cambió en otra pestaña'
    );
    expect(
        (screen.getByLabelText('Fecha del menú diario') as HTMLInputElement)
            .value
    ).toBe('2026-11-13');
    expect(
        (
            screen.getByRole('button', {
                name: 'Confirmar y guardar menú'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
});
it('creación usa POST y la revisión debe rehacerse después de volver a editar', async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue(
            new Response(JSON.stringify(savedMenuFixture()), { status: 201 })
        );
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(
        () => useApiMenuEditor(assessmentPatient, undefined, vi.fn(), vi.fn()),
        { wrapper }
    );
    const input = {
        values: { menu: savedMenuFixture().menu }
    } as unknown as FormState;
    act(() => result.current.handleSubmit(input));
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => result.current.edit());
    expect(result.current.review).toBeNull();
    act(() => result.current.save());
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => result.current.handleSubmit(input));
    act(() => result.current.save());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [, init] = fetchMock.mock.calls[0] as unknown as [
        string,
        RequestInit
    ];
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).not.toHaveProperty(
        'expectedRevision'
    );
});
it('autorrelleno dev no guarda ni confirma y respeta filas y exclusiones existentes', async () => {
    const saved = savedMenuFixture(),
        fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={saved}
            onSaved={vi.fn()}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Rellenar campos vacíos' })
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
        screen.queryByRole('button', { name: 'Confirmar y guardar menú' })
    ).toBeNull();
    expect(
        (screen.getByLabelText('Fecha del menú diario') as HTMLInputElement)
            .value
    ).toBe(saved.menu.date);
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    await screen.findByRole('button', { name: 'Confirmar y guardar menú' });
    expect(fetchMock).not.toHaveBeenCalled();
});
it('una respuesta de éxito incompleta se trata como guardado incierto, no como rechazo editable', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
            new Response(JSON.stringify({ id: 'respuesta-incompleta' }), {
                status: 200
            })
        ),
        onSaved = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={savedMenuFixture()}
            onSaved={onSaved}
            onClose={vi.fn()}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Confirmar y guardar menú' })
    );
    await screen.findByRole('button', { name: 'Reintentar el mismo guardado' });
    expect(onSaved).not.toHaveBeenCalled();
    expect(
        (
            screen.getByRole('button', {
                name: 'Volver a editar'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
});
it('archivar con un menú en revisión conserva la captura y bloquea una nueva escritura', async () => {
    const fetcher = vi.fn(),
        saved = savedMenuFixture(),
        onSaved = vi.fn(),
        onClose = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const view = render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={saved}
            onSaved={onSaved}
            onClose={onClose}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    await screen.findByRole('button', { name: 'Confirmar y guardar menú' });
    view.rerender(
        <ApiMenuEditor
            patient={{
                ...assessmentPatient,
                archivedAt: '2026-11-19T13:00:00.000Z'
            }}
            saved={saved}
            onSaved={onSaved}
            onClose={onClose}
        />
    );
    expect(
        (screen.getByLabelText('Fecha del menú diario') as HTMLInputElement)
            .value
    ).toBe(saved.menu.date);
    expect(
        (
            screen.getByRole('button', {
                name: 'Confirmar y guardar menú'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    fireEvent.click(
        screen.getByRole('button', { name: 'Confirmar y guardar menú' })
    );
    expect(fetcher).not.toHaveBeenCalled();
});
it('archivo no impide verificar un menú incierto mediante el mismo payload idempotente', async () => {
    const saved = savedMenuFixture(),
        writes: string[] = [],
        onSaved = vi.fn(),
        onClose = vi.fn();
    vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: unknown, init: RequestInit) => {
            writes.push(String(init.body));
            if (writes.length === 1) throw new TypeError('Respuesta perdida');
            return new Response(
                JSON.stringify({ ...saved, revision: 2, currentRevision: 2 })
            );
        })
    );
    const view = render(
        <ApiMenuEditor
            patient={assessmentPatient}
            saved={saved}
            onSaved={onSaved}
            onClose={onClose}
        />,
        { wrapper }
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar antes de guardar' })
    );
    fireEvent.click(
        await screen.findByRole('button', { name: 'Confirmar y guardar menú' })
    );
    await screen.findByRole('button', { name: 'Reintentar el mismo guardado' });
    view.rerender(
        <ApiMenuEditor
            patient={{
                ...assessmentPatient,
                archivedAt: '2026-11-19T13:00:00.000Z'
            }}
            saved={saved}
            onSaved={onSaved}
            onClose={onClose}
        />
    );
    fireEvent.click(
        screen.getByRole('button', { name: 'Reintentar el mismo guardado' })
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(writes).toHaveLength(2);
    expect(writes[0]).toBe(writes[1]);
});
