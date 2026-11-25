import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form } from 'informed';
import { afterEach, expect, it, vi } from 'vitest';
import Switch from './Switch';

afterEach(cleanup);

it('registra booleanos en Informed y admite teclado y valores iniciales', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    const change = vi.fn();
    render(
        <Form
            initialValues={{ enabled: true }}
            onSubmit={submit}
        >
            <Switch
                name="enabled"
                id="enabled"
                label="Indicaciones"
                onValueChange={change}
            />
            <button type="submit">Enviar</button>
        </Form>
    );
    const control = screen.getByRole('switch', { name: 'Indicaciones' });
    expect((control as HTMLInputElement).checked).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(control);
    await user.keyboard(' ');
    expect((control as HTMLInputElement).checked).toBe(false);
    expect(change).toHaveBeenCalledWith(false);
    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0][0].values.enabled).toBe(false);
});

it('respeta fieldsets deshabilitados sin cambiar el valor', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
        <Form>
            <fieldset disabled>
                <Switch
                    name="enabled"
                    id="enabled"
                    label="Indicaciones"
                    initialValue
                    onValueChange={change}
                />
            </fieldset>
        </Form>
    );
    await user.click(screen.getByRole('switch', { name: 'Indicaciones' }));
    expect(change).not.toHaveBeenCalled();
    expect((screen.getByRole('switch') as HTMLInputElement).checked).toBe(true);
});
