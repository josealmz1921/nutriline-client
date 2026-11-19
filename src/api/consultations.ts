import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from './client';
import { ApiError } from './errors';
import type { ApiPage } from './clinical';

export interface ConsultationDirectoryRow {
    id: string;
    patientId: string;
    occurredAt: string;
    reason: string;
    patient: { fullName: string; archivedAt: string | null };
}
export interface ConsultationDirectoryFilters {
    search: string;
    status: 'all' | 'active' | 'archived';
    order: 'recent' | 'oldest' | 'patient';
    fromDate: string;
    toDate: string;
}
export interface ConsultationDirectoryPage extends ApiPage<ConsultationDirectoryRow> {
    summary: { patients: number; archivedConsultations: number };
}
const count = z.number().int().nonnegative();
const directorySchema = z
    .object({
        data: z
            .array(
                z.object({
                    id: z.string().uuid(),
                    patientId: z.string().uuid(),
                    occurredAt: z.string().datetime(),
                    reason: z.string().min(1),
                    patient: z.object({
                        fullName: z.string().min(1),
                        archivedAt: z.string().datetime().nullable()
                    })
                })
            )
            .max(5),
        meta: z.object({
            page: z.number().int().positive(),
            pageSize: z.literal(5),
            total: count
        }),
        summary: z.object({ patients: count, archivedConsultations: count })
    })
    .refine(
        (value) =>
            value.summary.patients <= value.meta.total &&
            value.summary.archivedConsultations <= value.meta.total &&
            new Set(value.data.map((row) => row.id)).size ===
                value.data.length &&
            value.data.length ===
                Math.min(
                    5,
                    Math.max(0, value.meta.total - (value.meta.page - 1) * 5)
                )
    );
export const consultationsKey = (account: string) =>
    ['account', account, 'consultations'] as const;
export function consultationsQuery(
    account: string,
    page: number,
    filters: ConsultationDirectoryFilters
) {
    const params = new URLSearchParams({
        page: String(page),
        pageSize: '5',
        status: filters.status,
        order: filters.order
    });
    for (const key of ['search', 'fromDate', 'toDate'] as const)
        if (filters[key]) params.set(key, filters[key]);
    return queryOptions({
        queryKey: [...consultationsKey(account), { page, ...filters }],
        queryFn: async ({ signal }): Promise<ConsultationDirectoryPage> => {
            const result = directorySchema.safeParse(
                await apiRequest<unknown>(`/consultations?${params}`, {
                    signal
                })
            );
            if (!result.success || result.data.meta.page !== page)
                throw new ApiError(
                    422,
                    'El historial recibido es incompleto o incompatible. No se mostrarán resultados parciales.'
                );
            return result.data;
        },
        enabled: Boolean(account)
    });
}
