import { describe, expect, it } from 'vitest';
import type { ApiPatient } from '../../api/clinical';
import {
    identityChanges,
    identityLabel,
    initialIdentity,
    normalizeIdentity,
    validateGender,
    validateNationality
} from './patientIdentity';

const patient: ApiPatient = {
    id: 'test',
    fullName: 'Paciente ficticio',
    birthDate: '1990-01-01',
    email: 'test@example.invalid',
    phone: null,
    occupation: null,
    gender: null,
    nationality: 'UK',
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
};
describe('Identidad de pacientes API', () => {
    it('normaliza opcionales a null sin inferencias ni convertir códigos históricos', () => {
        expect(
            normalizeIdentity({
                fullName: ' Paciente ficticio ',
                birthDate: '1990-01-01',
                email: ' TEST@EXAMPLE.INVALID ',
                nationality: 'UK',
                photo: 'no transportar',
                reason: 'no transportar'
            })
        ).toEqual({
            fullName: patient.fullName,
            birthDate: patient.birthDate,
            email: patient.email,
            phone: null,
            occupation: null,
            gender: null,
            nationality: 'UK'
        });
    });
    it('compara valores normalizados y envía solo cambios', () => {
        const proposed = normalizeIdentity(initialIdentity(patient));
        expect(identityChanges(patient, proposed)).toEqual({});
        expect(identityChanges(patient, { ...proposed, email: null })).toEqual({
            email: null
        });
    });
    it('conserva todos los campos vacíos al iniciar un registro', () => {
        expect(
            Object.values(initialIdentity()).every((value) => value === '')
        ).toBe(true);
    });
    it('valida catálogo original y no fabrica valores desconocidos', () => {
        for (const code of ['UK', 'AN', 'TP', 'YU', 'MX'])
            expect(validateNationality(code)).toBeUndefined();
        expect(validateNationality('ZZ')).toBeTruthy();
        expect(validateGender('Otro')).toBeTruthy();
        expect(identityLabel('nationality', 'UK')).toBe('Reino Unido');
        expect(identityLabel('gender', null)).toBe('Sin especificar');
    });
});
