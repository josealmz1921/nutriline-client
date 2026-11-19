import type { ApiConsultation } from '../../api/clinical';
import type { AssessmentResult, SavedAssessment } from '../../api/assessment';
import { recallNutrients } from '../DietaryRecall/recallNutrients';

export function savedConsultationFixture(): ApiConsultation {
    const ids = {
        anthropometry: [
            'bmi',
            'waistHip',
            'waistHeight',
            'endomorphy',
            'mesomorphy',
            'ectomorphy',
            'pointX',
            'pointY'
        ],
        formulas: [
            'bmr',
            'exercise',
            'stress',
            'expenditure',
            'consumption',
            'balance',
            'fat',
            'fatKg',
            'density',
            'bone',
            'residual',
            'muscle',
            'bmi'
        ],
        recall: recallNutrients.map((row) => row.id),
        activities: ['metMinutes', 'kcal']
    };
    const results: AssessmentResult[] = Object.entries(ids).flatMap(
        ([group, keys]) =>
            keys.map((id) => ({
                group: group as AssessmentResult['group'],
                id,
                label: `${group} · ${id}`,
                unit: id === 'bmi' ? 'kg/m²' : '',
                value:
                    group === 'anthropometry' && id === 'bmi'
                        ? 99.876543
                        : null,
                detail: 'Instantánea original del cliente.'
            }))
    );
    const a: SavedAssessment = {
        schemaVersion: 1,
        engineVersion: 'nutriline-client-assessment-1',
        resultsOrigin: 'client-snapshot',
        clinicalApproval: false,
        timeZone: 'America/Mexico_City',
        measuredAt: '2026-11-05T16:15:00.000Z',
        localTimes: {
            occurredAt: '2026-11-05T10:30',
            measuredAt: '2026-11-05T10:15'
        },
        symptoms: ['Fiebre'],
        patientSnapshot: {
            id: 'synthetic-patient',
            fullName: 'Nombre histórico Álvarez',
            birthDate: '1990-01-01',
            updatedAt: '2026-11-05T08:00:00.000Z'
        },
        captures: {
            anthropometry: {
                measurementAvailability: 'captured',
                measurementState: 'fasting',
                weight: '70,1234',
                height: '175',
                supraspinale: '12.3456'
            },
            biochemistry: {
                availability: 'captured',
                collectedOn: '2026-11-03',
                laboratory: 'Laboratorio ficticio',
                results: {
                    glucose: {
                        value: '0',
                        unit: 'mg/dl',
                        reference: 'Transcripción ficticia',
                        interpretation: 'Texto manual sin validación clínica'
                    }
                }
            },
            recall: {
                availability: 'captured',
                meals: {
                    breakfast: {
                        status: 'captured',
                        preparations: [
                            {
                                name: 'Preparación ficticia',
                                foods: [
                                    {
                                        name: 'Manzana',
                                        quantity: '1',
                                        unit: 'pieza',
                                        catalogId: '1231'
                                    }
                                ]
                            }
                        ]
                    },
                    firstSnack: { status: 'notConsumed' },
                    lunch: {
                        status: 'unavailable',
                        preparations: [{ name: 'Borrador excluido secreto' }]
                    },
                    secondSnack: { status: 'notConsumed' },
                    dinner: { status: 'notConsumed' }
                }
            },
            habits: {
                availability: 'captured',
                mealsPerDay: '0',
                sleepHours: '7.5',
                activityStatus: 'captured',
                activities: [
                    {
                        name: 'Actividad ficticia',
                        duration: '30',
                        unit: 'minutes',
                        met: '2.5',
                        source: 'Fuente declarada no validada'
                    }
                ]
            },
            formulas: {
                availability: 'captured',
                referenceDate: '2026-11-05',
                sex: 'male',
                population: 'generalAdult',
                metabolicAuthor: 'valencia',
                fatInterpretation: 'Interpretación manual ficticia',
                bmiInterpretation: 'Sin diagnóstico automático'
            }
        },
        results,
        serverCalculations: {
            engineVersion: 'nutriline-server-assessment-1',
            catalogVersion: 'legacy-six-foods-1',
            resultsOrigin: 'server',
            clinicalApproval: false,
            calculatedAt: '2026-11-05T16:31:00.000Z',
            inputsHash: 'a'.repeat(64),
            arithmetic: 'IEEE-754 binary64',
            results: results.map((row) => ({
                ...row,
                value:
                    row.group === 'anthropometry' && row.id === 'bmi'
                        ? 24.123456
                        : row.group === 'anthropometry' && row.id === 'pointX'
                          ? 1.25
                          : row.group === 'anthropometry' && row.id === 'pointY'
                            ? -2.5
                            : row.group === 'activities'
                              ? 0
                              : null,
                subtotal:
                    row.group === 'recall' && row.id === 'energiaKcal'
                        ? 55
                        : undefined,
                methodCode: `${row.group}:${row.id}`,
                methodVersion: '1',
                status:
                    row.group === 'activities' ||
                    (row.group === 'anthropometry' &&
                        ['bmi', 'pointX', 'pointY'].includes(row.id))
                        ? 'calculated'
                        : 'unavailable',
                detail:
                    row.group === 'formulas'
                        ? 'Método pendiente de validar; sin resultado.'
                        : 'Valor persistido, no recalculado en el navegador.'
            }))
        }
    };
    return {
        id: 'synthetic-consultation',
        patientId: a.patientSnapshot.id,
        occurredAt: '2026-11-05T16:30:00.000Z',
        createdAt: '2026-11-05T16:31:00.000Z',
        reason: 'Consulta ficticia histórica',
        notes: 'Notas persistidas de esta consulta',
        anthropometry: null,
        calculations: [
            {
                methodCode: 'BMI',
                methodVersion: '1',
                value: '22.90',
                unit: 'kg/m2',
                calculatedAt: '2026-11-05T16:31:00.000Z'
            }
        ],
        assessmentVersion: 1,
        assessment: a
    };
}
