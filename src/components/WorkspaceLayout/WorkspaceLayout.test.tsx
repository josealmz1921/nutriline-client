import { afterEach, expect, it, vi } from 'vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WorkspaceLayout from './WorkspaceLayout';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function showMobileNavigation() {
    // jsdom no aplica media queries: simular el modo móvil.
    const navigation = screen.getByLabelText('Navegación móvil');
    navigation.style.display = 'grid';
    screen
        .getByRole('navigation', { name: 'Navegación principal' })
        .closest('aside')!.style.display = 'none';
    return navigation;
}

function LocationProbe() {
    const location = useLocation();
    return (
        <output data-testid="location">
            {location.pathname}
            {location.hash}
        </output>
    );
}

function renderLayout() {
    return render(
        <MemoryRouter initialEntries={['/dashboard/pacientes']}>
            <LocationProbe />
            <Routes>
                <Route
                    path="/dashboard"
                    element={<WorkspaceLayout />}
                >
                    <Route
                        path="pacientes"
                        element={<h1>Directorio</h1>}
                    />
                    <Route
                        path="inicio"
                        element={<h1>Resumen</h1>}
                    />
                    <Route
                        path="consultas"
                        element={<h1>Historial</h1>}
                    />
                    <Route
                        path="agenda"
                        element={<h1>Calendario</h1>}
                    />
                </Route>
            </Routes>
        </MemoryRouter>
    );
}

it('abre el menú móvil, permite cerrarlo con Escape y devuelve el foco', async () => {
    const user = userEvent.setup();
    renderLayout();
    showMobileNavigation();
    const trigger = screen.getByLabelText('Abrir menú');
    await user.click(trigger);
    expect(
        screen.getByRole('dialog', { name: 'Menú de navegación' })
    ).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
});

it('el enlace para saltar al contenido no cambia la ruta de demostración', async () => {
    const user = userEvent.setup();
    renderLayout();
    await user.click(screen.getByRole('link', { name: 'Saltar al contenido' }));
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(screen.getByTestId('location').textContent).toBe(
        '/dashboard/pacientes'
    );
});

it('navega a Inicio desde el menú móvil y cierra el diálogo', async () => {
    const user = userEvent.setup();
    renderLayout();
    showMobileNavigation();
    const trigger = screen.getByLabelText('Abrir menú');
    await user.click(trigger);
    await user.click(
        within(
            screen.getByRole('dialog', { name: 'Menú de navegación' })
        ).getByRole('link', { name: 'Inicio' })
    );
    await screen.findByRole('heading', { name: 'Resumen' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('location').textContent).toBe(
        '/dashboard/inicio'
    );
    expect(
        screen.getByRole('link', { name: 'Inicio', current: 'page' })
    ).toBeTruthy();
});
it('ordena los accesos móviles con Inicio en el centro y marca la sección activa', async () => {
    const user = userEvent.setup();
    renderLayout();
    const navigation = showMobileNavigation();
    expect(
        Array.from(navigation.children).map(
            (element) =>
                element.getAttribute('aria-label') || element.textContent
        )
    ).toEqual(['Pacientes', 'Consultas', 'Inicio', 'Agenda', 'Abrir menú']);
    expect(
        within(navigation)
            .getByRole('link', { name: 'Pacientes' })
            .getAttribute('aria-current')
    ).toBe('page');
    await user.click(
        within(navigation).getByRole('link', { name: 'Consultas' })
    );
    expect(
        await screen.findByRole('heading', { name: 'Historial' })
    ).toBeTruthy();
    expect(
        within(navigation)
            .getByRole('link', { name: 'Consultas' })
            .getAttribute('aria-current')
    ).toBe('page');
    await user.click(within(navigation).getByRole('link', { name: 'Agenda' }));
    expect(
        await screen.findByRole('heading', { name: 'Calendario' })
    ).toBeTruthy();
    await user.click(within(navigation).getByRole('link', { name: 'Inicio' }));
    expect(
        await screen.findByRole('heading', { name: 'Resumen' })
    ).toBeTruthy();
});
it('bloquea el scroll con el panel abierto y permite cerrar con la X o fuera del panel', async () => {
    const user = userEvent.setup();
    renderLayout();
    showMobileNavigation();
    const trigger = screen.getByLabelText('Abrir menú');
    const previousOverflow = document.body.style.overflow;
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    expect(
        screen
            .getByRole('dialog', { name: 'Menú de navegación' })
            .getAttribute('aria-modal')
    ).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.body.style.overflow).toBe(previousOverflow);
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
});
it('cierra el panel al volver al ancho de escritorio', async () => {
    let resize!: () => void;
    const media = {
        matches: false,
        addEventListener: vi.fn((_event: string, callback: () => void) => {
            resize = callback;
        }),
        removeEventListener: vi.fn()
    };
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => media)
    );
    const user = userEvent.setup();
    renderLayout();
    showMobileNavigation();
    await user.click(screen.getByLabelText('Abrir menú'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => {
        media.matches = true;
        resize();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
});
