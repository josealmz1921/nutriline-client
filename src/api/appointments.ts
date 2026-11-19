import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';
import { ApiError } from './errors';
import type {
    Appointment,
    AppointmentStatus
} from '../components/Agenda/agendaModel';
import type { ApiPage } from './clinical';
export interface ApiAppointment extends Appointment {
    timeZone: string;
    localStartsAt: string;
    version: number;
    createdAt: string;
    updatedAt: string;
    patient: { fullName: string; archivedAt: string | null };
}
export interface AppointmentSchedule {
    startsAt: string;
    localStartsAt: string;
    durationMinutes: number;
    timeZone: string;
    reason: string;
    notes: string;
}
export type AppointmentInput =
    | ({ patientId: string; patientUpdatedAt: string } & AppointmentSchedule)
    | ({ expectedVersion: number } & AppointmentSchedule)
    | {
          status: Exclude<AppointmentStatus, 'scheduled'>;
          expectedVersion: number;
      };
export type AppointmentOperation = 'create' | 'reschedule' | 'status';
export const appointmentsKey = (account: string) =>
    ['account', account, 'appointments'] as const;
function assertAppointment(row: ApiAppointment) {
    if (
        !row?.id ||
        !row.patientId ||
        !row.patient?.fullName ||
        !['scheduled', 'confirmed', 'attended', 'noShow', 'cancelled'].includes(
            row.status
        ) ||
        !Number.isInteger(row.version) ||
        row.version < 1 ||
        !Number.isFinite(Date.parse(row.startsAt)) ||
        !(Date.parse(row.endsAt) > Date.parse(row.startsAt))
    )
        throw new ApiError(
            422,
            'El formato de la cita no es compatible. No se mostrarán datos parciales.'
        );
}
export const appointmentQuery = (account: string, id: string) =>
    queryOptions({
        queryKey: [...appointmentsKey(account), 'detail', id],
        queryFn: async ({ signal }) => {
            const row = await apiRequest<ApiAppointment>(
                `/appointments/${encodeURIComponent(id)}`,
                { signal }
            );
            assertAppointment(row);
            if (row.id !== id)
                throw new ApiError(
                    422,
                    'La cita recibida no corresponde a la solicitada.'
                );
            return row;
        },
        enabled: Boolean(account && id)
    });
export const appointmentsQuery = (
    account: string,
    from: string,
    to: string,
    search: string,
    status: string
) =>
    queryOptions({
        queryKey: [...appointmentsKey(account), { from, to, search, status }],
        queryFn: async ({ signal }) => {
            const rows: ApiAppointment[] = [];
            let total = -1;
            // Load every page for the calendar, or fail visibly. Never paint a truncated agenda.
            for (let page = 1; page <= 100; page++) {
                const params = new URLSearchParams({
                    from,
                    to,
                    page: String(page),
                    pageSize: '100',
                    ...(search ? { search } : {}),
                    ...(status ? { status } : {})
                });
                const result = await apiRequest<ApiPage<ApiAppointment>>(
                    `/appointments?${params}`,
                    { signal }
                );
                if (
                    !Array.isArray(result.data) ||
                    !Number.isInteger(result.meta?.total) ||
                    result.meta.total < 0 ||
                    (total >= 0 && total !== result.meta.total)
                )
                    throw new ApiError(
                        422,
                        'La agenda cambió o su respuesta es incompleta. Actualiza el periodo antes de continuar.'
                    );
                total = result.meta.total;
                result.data.forEach(assertAppointment);
                rows.push(...result.data);
                if (new Set(rows.map((row) => row.id)).size !== rows.length)
                    throw new ApiError(
                        422,
                        'La agenda cambió durante la lectura. Actualiza para evitar citas omitidas.'
                    );
                if (rows.length === total) return rows;
                if (!result.data.length || rows.length > total) break;
            }
            throw new ApiError(
                422,
                'No se pudo cargar la agenda completa. Selecciona un periodo menor; no se mostrará una lista parcial.'
            );
        },
        enabled: Boolean(account)
    });
export async function writeAppointment(
    operation: AppointmentOperation,
    input: AppointmentInput & { clientRequestId: string },
    id?: string
) {
    const row = await apiRequest<ApiAppointment>(
        operation === 'create'
            ? '/appointments'
            : `/appointments/${encodeURIComponent(id!)}${operation === 'status' ? '/status' : ''}`,
        {
            method: operation === 'reschedule' ? 'PATCH' : 'POST',
            body: JSON.stringify(input)
        }
    );
    try {
        assertAppointment(row);
        if (
            (id && row.id !== id) ||
            row.version !==
                ('expectedVersion' in input ? input.expectedVersion + 1 : 1)
        )
            throw new Error('Respuesta inesperada');
    } catch {
        throw new Error(
            'No se pudo verificar la respuesta; el guardado puede haberse completado.'
        );
    }
    return row;
}
