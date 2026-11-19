import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { queryClient } from '../../api/queryClient';
import { acceptSession, clearSession } from '../../auth/sessionStore';
import {
    assessmentGrant,
    assessmentPatient
} from '../ApiConsultationRegistration/assessmentTestHelpers';
import { localDateTime } from '../ConsultationRegistration/consultationValidation';
import ApiAppointmentForm from './ApiAppointmentForm';
beforeEach(() => {
    clearSession();
    acceptSession(assessmentGrant);
});
afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
});
it('elige paciente real paginado y revisa con su versión, sin enviar escritura', async () => {
    const fetchMock = vi
            .fn()
            .mockImplementation(() =>
                Promise.resolve(
                    new Response(
                        JSON.stringify({
                            data: [assessmentPatient],
                            meta: { page: 1, pageSize: 5, total: 1 }
                        })
                    )
                )
            ),
        review = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <ApiAppointmentForm
                    timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
                    locked={false}
                    onReview={review}
                />
            </MemoryRouter>
        </QueryClientProvider>
    );
    fireEvent.click(
        await screen.findByRole('button', {
            name: `${assessmentPatient.fullName} · ${assessmentPatient.id}`
        })
    );
    const start = new Date(Date.now() + 3 * 86400000);
    start.setHours(10, 0, 0, 0);
    fireEvent.change(screen.getByLabelText('Fecha y hora de la cita'), {
        target: { value: localDateTime(start) }
    });
    fireEvent.change(screen.getByLabelText('Motivo de la cita'), {
        target: { value: 'Cita ficticia independiente' }
    });
    fireEvent.click(
        screen.getByRole('button', { name: 'Revisar cita antes de guardar' })
    );
    await waitFor(() => expect(review).toHaveBeenCalledOnce());
    expect(review.mock.calls[0][0]).toMatchObject({
        patientId: assessmentPatient.id,
        patientUpdatedAt: assessmentPatient.updatedAt,
        durationMinutes: 60,
        startsAt: start.toISOString()
    });
    expect(
        fetchMock.mock.calls.every(
            ([, init]) => !init?.method || init.method === 'GET'
        )
    ).toBe(true);
});
