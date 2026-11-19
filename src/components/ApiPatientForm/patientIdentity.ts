import type { ApiPatient, PatientIdentity } from '../../api/clinical';
import { legacyNationalities } from '../PatientRegistration/legacyNationalities';

export const identityFields: { key: keyof PatientIdentity; label: string }[] = [
    { key: 'fullName', label: 'Nombre completo' },
    { key: 'birthDate', label: 'Fecha de nacimiento' },
    { key: 'occupation', label: 'Ocupación' },
    { key: 'email', label: 'Correo electrónico' },
    { key: 'phone', label: 'Teléfono' },
    { key: 'gender', label: 'Género' },
    { key: 'nationality', label: 'Nacionalidad' }
];
const optional = (value: unknown) =>
    typeof value === 'string' ? value.trim() || null : null;
export function normalizeIdentity(
    values: Record<string, unknown>
): PatientIdentity {
    return {
        fullName: String(values.fullName ?? '').trim(),
        birthDate: String(values.birthDate ?? ''),
        email: optional(values.email)?.toLowerCase() ?? null,
        phone: optional(values.phone),
        occupation: optional(values.occupation),
        gender: optional(values.gender) as PatientIdentity['gender'],
        nationality: optional(values.nationality)
    };
}
export function initialIdentity(patient?: ApiPatient) {
    return Object.fromEntries(
        identityFields.map(({ key }) => [key, patient?.[key] ?? ''])
    );
}
export function identityChanges(
    original: ApiPatient,
    proposed: PatientIdentity
): Partial<PatientIdentity> {
    return Object.fromEntries(
        identityFields
            .filter(({ key }) => (original[key] ?? null) !== proposed[key])
            .map(({ key }) => [key, proposed[key]])
    );
}
export const identityLabel = (
    key: keyof PatientIdentity,
    value: string | null | undefined
) =>
    value
        ? key === 'nationality'
            ? (legacyNationalities.find((item) => item.value === value)
                  ?.label ?? value)
            : value
        : 'Sin especificar';
export const validateGender = (value: unknown) =>
    value && !['Hombre', 'Mujer'].includes(String(value))
        ? 'Selecciona una opción válida.'
        : undefined;
export const validateNationality = (value: unknown) =>
    value && !legacyNationalities.some((item) => item.value === value)
        ? 'Selecciona una nacionalidad del catálogo original.'
        : undefined;
