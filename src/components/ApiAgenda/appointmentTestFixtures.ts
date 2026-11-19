import type { ApiAppointment } from '../../api/appointments';
import { assessmentPatient } from '../ApiConsultationRegistration/assessmentTestHelpers';
export function apiAppointmentFixture(): ApiAppointment {
    const start = new Date(Date.now() + 3 * 86400000);
    start.setHours(10, 0, 0, 0);
    return {
        id: 'synthetic-appointment',
        patientId: assessmentPatient.id,
        patient: { fullName: assessmentPatient.fullName, archivedAt: null },
        startsAt: start.toISOString(),
        endsAt: new Date(start.getTime() + 3600000).toISOString(),
        localStartsAt: start.toISOString().slice(0, 16),
        timeZone: 'UTC',
        reason: 'Cita ficticia persistida',
        notes: 'Sin consulta automática',
        status: 'scheduled',
        version: 1,
        createdAt: '2026-11-19T10:00:00Z',
        updatedAt: '2026-11-19T10:00:00Z'
    };
}
