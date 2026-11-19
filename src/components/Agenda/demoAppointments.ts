import type { Appointment, AppointmentStatus } from './agendaModel';

// Se anclan al día local al iniciar la sesión, no a un historial clínico real.
export function demoAppointments(now = new Date()): Appointment[] {
    const make = (
        id: string,
        patientId: string,
        offset: number,
        hour: number,
        minute: number,
        duration: number,
        reason: string,
        status: AppointmentStatus
    ): Appointment => {
        const start = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + offset,
            hour,
            minute
        );
        return {
            id,
            patientId,
            startsAt: start.toISOString(),
            endsAt: new Date(start.getTime() + duration * 60000).toISOString(),
            reason,
            status,
            notes: 'Cita ficticia para explorar la agenda. No hay avisos enviados ni consulta registrada.'
        };
    };
    return [
        make(
            'DEMO-A001',
            'DEMO-001',
            0,
            9,
            0,
            60,
            'Evaluación inicial · Ejemplo',
            'confirmed'
        ),
        make(
            'DEMO-A002',
            'DEMO-002',
            0,
            11,
            0,
            45,
            'Seguimiento nutricional · Ejemplo',
            'scheduled'
        ),
        make(
            'DEMO-A003',
            'DEMO-003',
            0,
            16,
            0,
            60,
            'Revisión del plan · Ejemplo',
            'scheduled'
        ),
        make(
            'DEMO-A004',
            'DEMO-004',
            1,
            10,
            0,
            60,
            'Consulta de seguimiento · Ejemplo',
            'confirmed'
        ),
        make(
            'DEMO-A005',
            'DEMO-005',
            1,
            13,
            0,
            30,
            'Reprogramación pendiente · Ejemplo',
            'cancelled'
        ),
        make(
            'DEMO-A006',
            'DEMO-006',
            -1,
            9,
            0,
            60,
            'Primera visita · Ejemplo',
            'attended'
        )
    ];
}
