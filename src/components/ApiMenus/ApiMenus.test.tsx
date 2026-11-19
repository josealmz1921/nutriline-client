import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import {
    assessmentGrant,
    assessmentPatient
} from '../ApiConsultationRegistration/assessmentTestHelpers';
import { savedMenuFixture } from './menuTestFixtures';
import ApiMenus from './ApiMenus';
beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
});
it('lee listado y detalle, oculta borradores excluidos y recorre revisiones históricas', async () => {
    const saved = { ...savedMenuFixture(), revision: 2, currentRevision: 2 };
    const fetchMock = vi.fn(
        async (url: unknown) =>
            new Response(
                JSON.stringify(
                    String(url).includes('/patients/')
                        ? {
                              data: [
                                  {
                                      id: saved.id,
                                      date: saved.menu.date,
                                      revision: 2
                                  }
                              ],
                              meta: { page: 1, pageSize: 5, total: 1 }
                          }
                        : String(url).includes('/revisions/1')
                          ? { ...saved, revision: 1 }
                          : saved
                )
            )
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
        <QueryClientProvider client={queryClient}>
            <ApiMenus patient={assessmentPatient} />
        </QueryClientProvider>
    );
    fireEvent.click(
        await screen.findByRole('button', {
            name: '13 de noviembre de 2026 Revisión 2'
        })
    );
    await screen.findByRole('heading', {
        name: 'Menú del 13 de noviembre de 2026 · Revisión 2'
    });
    expect(screen.queryByText('Borrador excluido secreto')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Revisión anterior' }));
    await screen.findByRole('heading', {
        name: 'Menú del 13 de noviembre de 2026 · Revisión 1'
    });
    expect(
        screen.queryByRole('button', { name: 'Editar menú guardado' })
    ).toBeNull();
    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual(
        expect.arrayContaining([expect.stringContaining('/revisions/1')])
    );
});
it('error API no muestra fixtures y archivados no permiten crear', async () => {
    vi.stubGlobal(
        'fetch',
        vi
            .fn()
            .mockResolvedValue(
                new Response(
                    JSON.stringify({
                        error: { message: 'Servicio no disponible' }
                    }),
                    { status: 400 }
                )
            )
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiMenus
                    patient={{
                        ...assessmentPatient,
                        archivedAt: '2026-11-19T00:00:00Z'
                    }}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    await screen.findByText('Servicio no disponible');
    expect(
        screen.queryByRole('button', { name: 'Nuevo menú diario' })
    ).toBeNull();
    expect(screen.queryByText('Preparación ficticia independiente')).toBeNull();
});
it('versiones desconocidas no permiten editar ni exportar un detalle parcial', async () => {
    const saved = savedMenuFixture();
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async (url: unknown) =>
                new Response(
                    JSON.stringify(
                        String(url).includes('/patients/')
                            ? {
                                  data: [
                                      {
                                          id: saved.id,
                                          date: saved.menu.date,
                                          revision: 1
                                      }
                                  ],
                                  meta: { page: 1, pageSize: 5, total: 1 }
                              }
                            : { ...saved, schemaVersion: 2 }
                    )
                )
        )
    );
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiMenus patient={assessmentPatient} />
            </MemoryRouter>
        </QueryClientProvider>
    );
    fireEvent.click(
        await screen.findByRole('button', {
            name: '13 de noviembre de 2026 Revisión 1'
        })
    );
    await screen.findByText(
        /Versión, captura o identidad del menú no compatible/
    );
    expect(
        screen.queryByRole('button', { name: 'Editar menú guardado' })
    ).toBeNull();
    expect(
        screen.queryByRole('button', { name: 'Ver PDF del menú guardado' })
    ).toBeNull();
});
