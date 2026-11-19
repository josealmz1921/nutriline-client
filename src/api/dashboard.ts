import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from './client';
import { ApiError } from './errors';

const instant = z.string().datetime();
const count = z.number().int().nonnegative();
const patient = z.object({
    fullName: z.string().min(1),
    archivedAt: instant.nullable()
});
const schema = z
    .object({
        asOf: instant,
        totals: z.object({
            activePatients: count,
            archivedPatients: count,
            consultations: count,
            withoutConsultations: count,
            upcomingAppointments: count
        }),
        recentConsultations: z
            .array(
                z.object({
                    id: z.string().uuid(),
                    patientId: z.string().uuid(),
                    reason: z.string(),
                    occurredAt: instant,
                    createdAt: instant,
                    patient
                })
            )
            .max(5),
        upcomingAppointments: z
            .array(
                z.object({
                    id: z.string().uuid(),
                    patientId: z.string().uuid(),
                    reason: z.string(),
                    startsAt: instant,
                    endsAt: instant,
                    status: z.enum(['scheduled', 'confirmed']),
                    timeZone: z.string().min(1),
                    patient
                })
            )
            .max(5)
    })
    .superRefine((data, context) => {
        if (
            data.totals.withoutConsultations > data.totals.activePatients ||
            data.recentConsultations.length !==
                Math.min(5, data.totals.consultations) ||
            data.upcomingAppointments.length !==
                Math.min(5, data.totals.upcomingAppointments) ||
            new Set(data.recentConsultations.map((row) => row.id)).size !==
                data.recentConsultations.length ||
            new Set(data.upcomingAppointments.map((row) => row.id)).size !==
                data.upcomingAppointments.length ||
            data.upcomingAppointments.some(
                (row) =>
                    Date.parse(row.startsAt) < Date.parse(data.asOf) ||
                    Date.parse(row.endsAt) <= Date.parse(row.startsAt)
            )
        )
            context.addIssue({
                code: 'custom',
                message: 'Resumen inconsistente'
            });
    });
export const dashboardQuery = (account: string) =>
    queryOptions({
        queryKey: ['account', account, 'dashboard'],
        enabled: Boolean(account),
        staleTime: 0,
        queryFn: async ({ signal }) => {
            const result = schema.safeParse(
                await apiRequest<unknown>('/dashboard', { signal })
            );
            if (!result.success)
                throw new ApiError(
                    422,
                    'El resumen recibido es incompleto o incompatible. No se mostrarán indicadores parciales.'
                );
            return result.data;
        }
    });
