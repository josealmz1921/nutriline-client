import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import FullPageLoader from './FullPageLoader';
import QueryShimmer from '../QueryShimmer';

afterEach(cleanup);
it('presenta estado accesible y alternativa estática sin matchMedia', () => {
    const { container } = render(<FullPageLoader />);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
    expect(
        screen.getByText('Preparando tu espacio de nutrición…')
    ).toBeTruthy();
    expect(container.querySelector('svg')).toBeTruthy();
});
it('el shimmer expone un solo estado sin anunciar bloques decorativos', () => {
    const { container } = render(
        <QueryShimmer
            kind="record"
            label="Cargando expediente…"
        />
    );
    expect(screen.getByRole('status').textContent).toContain(
        'Cargando expediente…'
    );
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy();
});
