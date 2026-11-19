import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';
import type { PatientPreview } from '../components/Patients/types';
import type { SavedAssessment } from './assessment';

export interface ApiPatient {
    id: string;
    fullName: string;
    birthDate: string;
    email: string | null;
    phone: string | null;
    occupation: string | null;
    archivedAt: string | null;
    createdAt: string;
    updatedAt: string;
    gender: 'Hombre' | 'Mujer' | null;
    nationality: string | null;
}
export interface ApiConsultation {
    id: string;
    patientId: string;
    occurredAt: string;
    reason: string;
    notes: string | null;
    createdAt: string;
    anthropometry: {
        measuredAt: string;
        weightKg: string;
        heightCm: string;
        waistCm: string | null;
        hipCm: string | null;
    } | null;
    calculations: {
        methodCode: string;
        methodVersion: string;
        value: string;
        unit: string;
        calculatedAt: string;
    }[];
    assessmentVersion?: number | null;
    clientRequestId?: string | null;
    assessment?: SavedAssessment | null;
}
export interface ApiPage<T> {
    data: T[];
    meta: { page: number; pageSize: number; total: number };
}
const keys = (account: string) => ['account', account] as const;
export const patientsKey = (account: string) =>
    [...keys(account), 'patients'] as const;
export type PatientIdentity = Pick<
    ApiPatient,
    | 'fullName'
    | 'birthDate'
    | 'email'
    | 'phone'
    | 'occupation'
    | 'gender'
    | 'nationality'
>;
export const createPatient = (input: PatientIdentity) =>
    apiRequest<ApiPatient>('/patients', {
        method: 'POST',
        body: JSON.stringify(input)
    });
export const updatePatient = (
    id: string,
    changes: Partial<PatientIdentity>,
    expectedUpdatedAt: string
) =>
    apiRequest<ApiPatient>(`/patients/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...changes, expectedUpdatedAt })
    });
export function patientsQuery(
    account: string,
    page: number,
    search: string,
    archived: boolean
) {
    const params = new URLSearchParams({
        page: String(page),
        pageSize: '5',
        archived: String(archived),
        ...(search ? { search } : {})
    });
    return queryOptions({
        queryKey: [...keys(account), 'patients', { page, search, archived }],
        queryFn: ({ signal }) =>
            apiRequest<ApiPage<ApiPatient>>(`/patients?${params}`, { signal }),
        enabled: Boolean(account)
    });
}
export const patientQuery = (account: string, id: string) =>
    queryOptions({
        queryKey: [...keys(account), 'patient', id],
        queryFn: ({ signal }) =>
            apiRequest<ApiPatient>(`/patients/${encodeURIComponent(id)}`, {
                signal
            }),
        enabled: Boolean(account && id)
    });
export const historyQuery = (account: string, id: string, page: number) =>
    queryOptions({
        queryKey: [...keys(account), 'patient', id, 'history', page],
        queryFn: ({ signal }) =>
            apiRequest<ApiPage<ApiConsultation>>(
                `/patients/${encodeURIComponent(id)}/consultations?page=${page}&pageSize=5`,
                { signal }
            ),
        enabled: Boolean(account && id)
    });
export const consultationQuery = (account: string, id: string) =>
    queryOptions({
        queryKey: [...keys(account), 'consultation', id],
        queryFn: ({ signal }) =>
            apiRequest<ApiConsultation>(
                `/consultations/${encodeURIComponent(id)}`,
                { signal }
            ),
        enabled: Boolean(account && id)
    });

export function patientPreview(
    patient: ApiPatient,
    reference = new Date()
): PatientPreview {
    const today = reference.toISOString().slice(0, 10);
    const age =
        Number(today.slice(0, 4)) -
        Number(patient.birthDate.slice(0, 4)) -
        (today.slice(5) < patient.birthDate.slice(5) ? 1 : 0);
    return {
        id: patient.id,
        name: patient.fullName,
        age,
        email: patient.email || 'Sin especificar',
        phone: patient.phone || 'Sin especificar',
        status: patient.archivedAt ? 'archived' : 'active',
        registeredAt: patient.createdAt.slice(0, 10),
        lastVisit: undefined
    };
}
export function displayInstant(instant: string, timeZone: string) {
    return new Date(instant).toLocaleString('es-MX', {
        timeZone,
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}
