import type { ApiPatient } from '../../api/clinical';

export const archivePatientFixture: ApiPatient = {
    id: '30000000-0000-4000-8000-000000000001',
    fullName: 'Paciente ficticio para archivo',
    birthDate: '1990-01-01',
    email: null,
    phone: null,
    occupation: null,
    gender: null,
    nationality: null,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-11-19T12:00:00.000Z'
};
export const archivedPatientFixture: ApiPatient = {
    ...archivePatientFixture,
    archivedAt: '2026-11-19T13:00:00.000Z',
    updatedAt: '2026-11-19T13:00:00.000Z'
};
