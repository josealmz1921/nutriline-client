import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Agenda from './Agenda';
import { useAgendaStore } from './agendaStore';
import { demoAppointments } from './demoAppointments';
import { selectRecallOption } from '../DietaryRecall/recallTestHelpers';
import { demoPatientRecords } from '../PatientRecord/demoPatientRecords';

const now = new Date(2026, 10, 13, 8);
beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: true }))
    );
    useAgendaStore.setState({ appointments: demoAppointments(now) });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});
const renderAgenda = () =>
    render(
        <MemoryRouter>
            <Agenda />
        </MemoryRouter>
    );
const fillNew = async (
    user: ReturnType<typeof userEvent.setup>,
    startsAt = '2026-11-14T15:00'
) => {
    await selectRecallOption(
        user,
        'Paciente de la cita',
        'Mariana Solís Peña · DEMO-001'
    );
    fireEvent.change(screen.getByLabelText('Fecha y hora de la cita'), {
        target: { value: startsAt }
    });
    fireEvent.change(screen.getByLabelText('Motivo de la cita'), {
        target: { value: 'Seguimiento ficticio de agenda' }
    });
};

describe('Agenda de demostración', () => {
    it('inicia con listado móvil, filtra sin acentos y navega periodos sin inventar resultados', async () => {
        const user = userEvent.setup();
        renderAgenda();
        expect(document.title).toBe('Agenda · nutri.io');
        expect(
            screen
                .getByRole('button', { name: 'Listado' })
                .getAttribute('aria-pressed')
        ).toBe('true');
        expect(
            screen.getAllByRole('button', { name: /Ver cita de/ })
        ).toHaveLength(6);
        fireEvent.change(screen.getByLabelText('Buscar paciente o motivo'), {
            target: { value: 'sofia' }
        });
        expect(
            screen.getAllByRole('button', { name: /Ver cita de/ })
        ).toHaveLength(1);
        await user.click(
            screen.getByRole('button', { name: 'Periodo siguiente' })
        );
        expect(
            screen.getByText(
                'No hay citas en este mes con los filtros seleccionados.'
            )
        ).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Hoy' }));
        expect(
            screen.getByRole('button', { name: /Ver cita de Sofía/ })
        ).toBeTruthy();
    });
    it('valida y añade solo en memoria; abrir/cerrar un formulario no añade una cita', async () => {
        const user = userEvent.setup();
        renderAgenda();
        await user.click(screen.getByRole('button', { name: 'Nueva cita' }));
        await user.click(
            screen.getByRole('button', { name: 'Añadir cita de demostración' })
        );
        expect(screen.getByText('Captura el motivo de la cita.')).toBeTruthy();
        expect(useAgendaStore.getState().appointments).toHaveLength(6);
        await fillNew(user);
        await user.click(
            screen.getByRole('button', { name: 'Añadir cita de demostración' })
        );
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(useAgendaStore.getState().appointments).toHaveLength(7);
        expect(screen.getByRole('status').textContent).toContain(
            'No se guardó'
        );
        await user.click(screen.getByRole('button', { name: 'Nueva cita' }));
        await user.click(
            screen.getByRole('button', { name: 'Volver sin aplicar cambios' })
        );
        expect(useAgendaStore.getState().appointments).toHaveLength(7);
    });
    it('detecta un cruce aunque los filtros oculten la cita que ocupa el horario', async () => {
        const user = userEvent.setup();
        renderAgenda();
        fireEvent.change(screen.getByLabelText('Buscar paciente o motivo'), {
            target: { value: 'Carlos' }
        });
        await user.click(screen.getByRole('button', { name: 'Nueva cita' }));
        await fillNew(user, '2026-11-13T09:30');
        await user.click(
            screen.getByRole('button', { name: 'Añadir cita de demostración' })
        );
        expect(
            screen.getByText(/Este horario se cruza con otra cita/)
        ).toBeTruthy();
        expect(useAgendaStore.getState().appointments).toHaveLength(6);
        expect(screen.getByRole('dialog')).toBeTruthy();
    });
    it('reprograma el mismo registro y pide confirmación antes de cancelar', async () => {
        const user = userEvent.setup();
        renderAgenda();
        await user.click(
            screen.getByRole('button', { name: /Ver cita de Javier/ })
        );
        expect(
            screen
                .getByRole('link', { name: 'Preparar consulta' })
                .getAttribute('href')
        ).toBe('/dashboard/pacientes/DEMO-004/consultas/nueva');
        await user.click(
            screen.getByRole('button', { name: 'Reprogramar cita' })
        );
        expect(
            (
                screen.getByLabelText(
                    'Fecha y hora de la cita'
                ) as HTMLInputElement
            ).value
        ).toBe('2026-11-14T10:00');
        fireEvent.change(screen.getByLabelText('Fecha y hora de la cita'), {
            target: { value: '2026-11-14T11:00' }
        });
        await user.click(
            screen.getByRole('button', {
                name: 'Aplicar reprogramación de demostración'
            })
        );
        expect(useAgendaStore.getState().appointments).toHaveLength(6);
        expect(
            new Date(
                useAgendaStore
                    .getState()
                    .appointments.find((item) => item.id === 'DEMO-A004')!
                    .startsAt
            ).getHours()
        ).toBe(11);
        await user.click(
            screen.getByRole('button', { name: /Ver cita de Javier/ })
        );
        expect(
            (
                screen.getByRole('button', {
                    name: 'Marcar asistencia'
                }) as HTMLButtonElement
            ).disabled
        ).toBe(true);
        await user.click(screen.getByRole('button', { name: 'Cancelar cita' }));
        expect(
            useAgendaStore
                .getState()
                .appointments.find((item) => item.id === 'DEMO-A004')?.status
        ).toBe('confirmed');
        await user.click(
            screen.getByRole('button', { name: 'Conservar estado actual' })
        );
        await user.click(screen.getByRole('button', { name: 'Cancelar cita' }));
        await user.click(
            screen.getByRole('button', { name: 'Confirmar cambio de estado' })
        );
        expect(
            within(screen.getByRole('dialog')).getByText('Cancelada')
        ).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Reprogramar cita' })
        ).toBeNull();
        expect(
            screen.queryByRole('link', { name: 'Preparar consulta' })
        ).toBeNull();
    });
    it('marcar asistencia no registra una consulta ni altera el expediente', async () => {
        vi.setSystemTime(new Date(2026, 10, 13, 12));
        const before = JSON.stringify(demoPatientRecords);
        const user = userEvent.setup();
        renderAgenda();
        await user.click(
            screen.getByRole('button', { name: /Ver cita de Mariana/ })
        );
        await user.click(
            screen.getByRole('button', { name: 'Marcar asistencia' })
        );
        await user.click(
            screen.getByRole('button', { name: 'Confirmar cambio de estado' })
        );
        expect(
            within(screen.getByRole('dialog')).getByText('Asistió')
        ).toBeTruthy();
        expect(JSON.stringify(demoPatientRecords)).toBe(before);
        expect(screen.getByRole('status').textContent).toContain(
            'No registra una consulta'
        );
    });
    it('renderiza React Big Calendar y abre una cita mensual con teclado', async () => {
        // jsdom no calcula el layout que Big Calendar necesita para medir las filas.
        vi.spyOn(
            HTMLElement.prototype,
            'getBoundingClientRect'
        ).mockImplementation(function (this: HTMLElement) {
            return new DOMRect(
                0,
                0,
                1000,
                this.classList.contains('rbc-month-row') ? 140 : 20
            );
        });
        const user = userEvent.setup();
        renderAgenda();
        await user.click(screen.getByRole('button', { name: 'Mes' }));
        const event = await screen.findByRole(
            'button',
            { name: /Ver cita · 09:00 · Mariana/ },
            { timeout: 10000 }
        );
        expect(event.getAttribute('tabindex')).toBe('0');
        event.focus();
        await user.keyboard('{Enter}');
        expect(
            await screen.findByRole('dialog', { name: 'Detalle de cita' })
        ).toBeTruthy();
    }, 20000);
});
