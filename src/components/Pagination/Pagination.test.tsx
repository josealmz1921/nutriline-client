import {
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Pagination from './Pagination';

afterEach(cleanup);
const defaults = {
    page: 1,
    pageCount: 10,
    total: 50,
    first: 1,
    last: 5,
    itemLabel: 'pacientes',
    ariaLabel: 'Paginación de pacientes',
    onPageChange: vi.fn()
};

it('muestra el rango, destaca la página y permite saltar directamente sin enviar formularios', () => {
    const change = vi.fn();
    render(
        <Pagination
            {...defaults}
            onPageChange={change}
        />
    );
    const nav = screen.getByRole('navigation', { name: defaults.ariaLabel });
    expect(screen.getByRole('status').textContent).toBe('1–5 de 50 pacientes');
    expect(
        within(nav)
            .getByRole('button', { name: 'Página 1' })
            .getAttribute('aria-current')
    ).toBe('page');
    expect(
        (
            within(nav).getByRole('button', {
                name: 'Página anterior'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    fireEvent.click(within(nav).getByRole('button', { name: 'Página 10' }));
    expect(change).toHaveBeenCalledExactlyOnceWith(10);
    expect(
        [...nav.querySelectorAll('button')].every(
            (button) => button.type === 'button'
        )
    ).toBe(true);
});

it('mantiene acotados los controles con miles de páginas, con extremos y puntos suspensivos', () => {
    render(
        <Pagination
            {...defaults}
            page={500}
            pageCount={1000}
            total={5000}
            first={2496}
            last={2500}
        />
    );
    const nav = screen.getByRole('navigation');
    expect(within(nav).getAllByRole('button')).toHaveLength(7);
    expect(within(nav).getByRole('button', { name: 'Página 1' })).toBeTruthy();
    expect(
        within(nav).getByRole('button', { name: 'Página 1000' })
    ).toBeTruthy();
    expect(within(nav).getAllByText('…')).toHaveLength(2);
});

it('bloquea todos los cambios mientras carga y no repite la página actual', () => {
    const change = vi.fn();
    const view = render(
        <Pagination
            {...defaults}
            busy
            onPageChange={change}
        />
    );
    screen.getAllByRole('button').forEach((button) => {
        expect((button as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(button);
    });
    expect(change).not.toHaveBeenCalled();
    view.rerender(
        <Pagination
            {...defaults}
            onPageChange={change}
        />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Página 1' }));
    expect(change).not.toHaveBeenCalled();
});

it('presenta vacíos y límites sin inventar una página cero ni resultados', () => {
    const view = render(
        <Pagination
            {...defaults}
            pageCount={0}
            total={0}
            first={0}
            last={0}
        />
    );
    expect(screen.getByRole('status').textContent).toBe('0 de 0 pacientes');
    expect(screen.getByText('Página 1 de 1')).toBeTruthy();
    expect(
        (
            screen.getByRole('button', {
                name: 'Página siguiente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
    view.rerender(
        <Pagination
            {...defaults}
            page={10}
            first={46}
            last={50}
        />
    );
    expect(
        (
            screen.getByRole('button', {
                name: 'Página siguiente'
            }) as HTMLButtonElement
        ).disabled
    ).toBe(true);
});
