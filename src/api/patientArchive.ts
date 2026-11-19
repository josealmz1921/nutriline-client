import { z } from 'zod';
import { apiRequest } from './client';
import type { ApiPatient } from './clinical';

const patientSchema = z.object({
    id: z.string().uuid(),
    fullName: z.string().min(1),
    birthDate: z.string().date(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    occupation: z.string().nullable(),
    gender: z.enum(['Hombre', 'Mujer']).nullable(),
    nationality: z.string().nullable(),
    archivedAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime()
});

export function archiveResponse(value: unknown, id: string): ApiPatient {
    const result = patientSchema.safeParse(value);
    if (!result.success || result.data.id !== id)
        throw new Error('No se pudo verificar la respuesta del paciente.');
    return result.data;
}

export async function archivePatient(id: string): Promise<ApiPatient> {
    const row = archiveResponse(
        await apiRequest<unknown>(
            `/patients/${encodeURIComponent(id)}/archive`,
            { method: 'POST', body: '{}' }
        ),
        id
    );
    // Un 200 incompleto puede haber confirmado la transacción. No asumir fracaso.
    if (!row.archivedAt)
        throw new Error('La respuesta no confirma el archivo del paciente.');
    return row;
}

export async function reactivatePatient(
    id: string,
    expectedUpdatedAt: string
): Promise<ApiPatient> {
    const row = archiveResponse(
        await apiRequest<unknown>(
            `/patients/${encodeURIComponent(id)}/reactivate`,
            {
                method: 'POST',
                body: JSON.stringify({ expectedUpdatedAt })
            }
        ),
        id
    );
    if (row.archivedAt !== null)
        throw new Error(
            'La respuesta no confirma la reactivación del paciente.'
        );
    return row;
}
