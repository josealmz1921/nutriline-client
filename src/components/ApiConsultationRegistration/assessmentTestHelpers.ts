import type { ApiPatient } from '../../api/clinical';
import type { SessionGrant } from '../../auth/sessionStore';
import type { ConsultationReview } from '../ConsultationWizard/consultationModel';
import { reviewBiochemistry } from '../Biochemistry/biochemistryModel';
import { reviewRecall } from '../DietaryRecall/recallModel';
import { reviewHabits } from '../Habits/habitsModel';
import { reviewFormulas } from '../AssessmentFormulas/formulaModel';

export const assessmentPatient: ApiPatient = {
    id: 'test-patient',
    fullName: 'Paciente ficticio de consulta',
    birthDate: '1990-01-01',
    email: null,
    phone: null,
    occupation: null,
    gender: null,
    nationality: null,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-11-13T07:00:00.000Z'
};
export const assessmentGrant: SessionGrant = {
    sessionExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    accessToken: 'fictitious-access',
    tokenType: 'Bearer',
    expiresIn: 300,
    user: {
        id: 'assessment-account',
        email: 'test@nutriline.example',
        role: 'NUTRITIONIST',
        status: 'ACTIVE',
        nutritionistProfile: {
            id: 'assessment-profile',
            displayName: 'Cuenta ficticia',
            timezone: 'America/Mexico_City'
        }
    }
};
export function assessmentReview(): ConsultationReview {
    const captures = {
        anthropometry: {
            measurementAvailability: 'captured',
            measurementState: '',
            weight: '70,1234',
            height: '175',
            supraspinale: '12.3456'
        },
        biochemistry: {
            availability: 'unavailable',
            results: { glucose: { value: 'inválido excluido', unit: 'mg/dl' } }
        },
        recall: {
            availability: 'notPerformed',
            meals: {
                breakfast: {
                    status: 'captured',
                    preparations: [
                        {
                            name: 'Borrador excluido',
                            foods: [
                                {
                                    name: 'Ejemplo',
                                    quantity: 'inválida',
                                    unit: ''
                                }
                            ]
                        }
                    ]
                }
            }
        },
        habits: { availability: 'notPerformed', sleepHours: 'inválido' },
        formulas: {
            availability: 'notPerformed',
            referenceDate: 'inválida',
            metabolicAuthor: 'mifflin'
        }
    };
    const biochemistry = reviewBiochemistry(captures.biochemistry);
    const info = {
        occurredAt: '2026-11-05T10:30',
        measuredAt: '2026-11-05T10:15',
        reason: 'Consulta ficticia',
        notes: '',
        symptoms: ['Fiebre']
    };
    return {
        info,
        captures,
        biochemistry,
        formulas: reviewFormulas(captures.formulas),
        clientRequestId: '40000000-0000-4000-8000-000000000001',
        patientUpdatedAt: assessmentPatient.updatedAt,
        context: {
            birthDate: assessmentPatient.birthDate,
            name: assessmentPatient.fullName,
            measurements: captures.anthropometry,
            biochemistry,
            recall: reviewRecall(captures.recall),
            habits: reviewHabits(captures.habits),
            evaluation: {
                ...info,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
            }
        }
    };
}
