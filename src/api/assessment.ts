import { apiRequest } from './client';
import { ApiError } from './errors';
import type { ApiConsultation } from './clinical';
import type {
    ConsultationReview,
    CaptureSection
} from '../components/ConsultationWizard/consultationModel';
import { calculateAnthropometry } from '../components/Anthropometry/anthropometryCalculations';
import { calculateFormulas } from '../components/AssessmentFormulas/formulaCalculations';
import { calculateRecall } from '../components/DietaryRecall/recallCalculations';
import { calculateActivities } from '../components/Habits/habitsModel';
import {
    localDateTime,
    validateConsultationDates,
    validateConsultationTime
} from '../components/ConsultationRegistration/consultationValidation';

export interface AssessmentResult {
    group: 'anthropometry' | 'formulas' | 'recall' | 'activities';
    id: string;
    label: string;
    unit: string;
    value: number | null;
    detail: string;
    subtotal?: number | null;
}
export interface AssessmentCapture {
    schemaVersion: 1;
    engineVersion: 'nutriline-client-assessment-1';
    resultsOrigin: 'client-snapshot';
    clinicalApproval: false;
    timeZone: string;
    measuredAt: string | null;
    localTimes: { occurredAt: string; measuredAt: string | null };
    symptoms: string[];
    captures: Record<CaptureSection, Record<string, unknown>>;
    results: AssessmentResult[];
}
export interface ServerCalculations {
    engineVersion: string;
    catalogVersion: string;
    resultsOrigin: 'server';
    clinicalApproval: false;
    calculatedAt: string;
    inputsHash: string;
    arithmetic: string;
    results: (AssessmentResult & {
        methodCode: string;
        methodVersion: string;
        status: 'calculated' | 'excluded' | 'unavailable';
    })[];
}
export interface SavedAssessment extends AssessmentCapture {
    patientSnapshot: {
        id: string;
        fullName: string;
        birthDate: string;
        updatedAt: string;
    };
    serverCalculations?: ServerCalculations;
}
export interface CompleteConsultationInput {
    occurredAt: string;
    reason: string;
    notes: string | null;
    patientUpdatedAt: string;
    clientRequestId: string;
    assessment: AssessmentCapture;
}

export function buildConsultationInput(
    review: ConsultationReview
): CompleteConsultationInput {
    const timeZone = review.context.evaluation?.timeZone;
    if (!review.patientUpdatedAt || !timeZone)
        throw new ApiError(
            400,
            'Falta la versión del paciente o la zona horaria. No se envió información.'
        );
    if (timeZone !== Intl.DateTimeFormat().resolvedOptions().timeZone)
        throw new ApiError(
            400,
            'La zona del dispositivo cambió durante la captura. Revisa las fechas antes de guardar.'
        );
    if (
        Object.keys(
            validateConsultationDates(
                review.info as unknown as Record<string, unknown>,
                review.context.birthDate
            )
        ).length
    )
        throw new ApiError(
            400,
            'Revisa las fechas: la consulta no puede ser futura, anterior al nacimiento ni previa a la medición.'
        );
    const toInstant = (raw: string) => {
        if (
            validateConsultationTime(raw) ||
            localDateTime(new Date(raw)) !== raw
        )
            throw new ApiError(
                400,
                'La fecha y hora no son válidas en la zona de este dispositivo.'
            );
        return new Date(raw).toISOString();
    };
    const unavailable = ['notPerformed', 'unavailable'].includes(
        String(review.context.measurements.measurementAvailability)
    );
    if (!unavailable && !review.info.measuredAt)
        throw new ApiError(
            400,
            'Registra la fecha y hora de medición antes de guardar medidas capturadas.'
        );
    const a = calculateAnthropometry(
        unavailable ? {} : review.context.measurements
    );
    const results: AssessmentResult[] = (
        [
            'bmi',
            'waistHip',
            'waistHeight',
            'endomorphy',
            'mesomorphy',
            'ectomorphy'
        ] as const
    ).map((id, index) => ({
        group: 'anthropometry',
        id,
        label: [
            'IMC numérico',
            'Índice cintura/cadera',
            'Índice cintura/talla',
            'Endomorfia',
            'Mesomorfia',
            'Ectomorfia'
        ][index],
        unit: id === 'bmi' ? 'kg/m²' : '',
        value: a[id].value,
        detail:
            a[id].error ||
            (a[id].missing.length
                ? `Falta: ${a[id].missing.join(', ')}`
                : 'Resultado numérico descriptivo, sin clasificación clínica.')
    }));
    results.push(
        ...(['x', 'y'] as const).map((axis) => ({
            group: 'anthropometry' as const,
            id: axis === 'x' ? 'pointX' : 'pointY',
            label: `Somatotipo · ${axis.toUpperCase()}`,
            unit: '',
            value: a.point?.[axis] ?? null,
            detail: 'Coordenada sin zonas de interpretación; requiere las tres componentes.'
        }))
    );
    results.push(
        ...calculateFormulas(review.formulas, review.context).map((row) => ({
            ...row,
            group: 'formulas' as const
        }))
    );
    results.push(
        ...calculateRecall(review.context.recall).map((row) => ({
            group: 'recall' as const,
            id: row.id,
            label: row.label,
            unit: row.unit,
            value: row.value,
            subtotal: row.subtotal,
            detail: `${row.count}/${row.foodCount} alimentos con referencia; ${row.unknownMeals} tiempos sin información completa. ${row.additive ? 'Un subtotal no equivale al consumo diario completo.' : 'Columna histórica no sumable: falta verificar unidad o método.'}`
        }))
    );
    const activities = calculateActivities(
        review.context.habits,
        unavailable ? undefined : review.context.measurements.weight
    );
    results.push(
        {
            group: 'activities',
            id: 'metMinutes',
            label: 'MET·min declarados',
            unit: 'MET·min',
            value: activities.metMinutes,
            detail: 'Solo actividades con duración, MET y fuente disponibles. Ninguna actividad declarada admite cero; desconocido no es cero.'
        },
        {
            group: 'activities',
            id: 'kcal',
            label: 'Energía bruta de actividades',
            unit: 'kcal',
            value: activities.kcal,
            detail: 'MET × 0.0175 × peso × minutos. No representa gasto diario ni se suma automáticamente a TMB.'
        }
    );
    const assessment: AssessmentCapture = {
        schemaVersion: 1,
        engineVersion: 'nutriline-client-assessment-1',
        resultsOrigin: 'client-snapshot',
        clinicalApproval: false,
        timeZone,
        measuredAt: review.info.measuredAt
            ? toInstant(review.info.measuredAt)
            : null,
        localTimes: {
            occurredAt: review.info.occurredAt,
            measuredAt: review.info.measuredAt || null
        },
        symptoms: [...review.info.symptoms],
        captures: JSON.parse(JSON.stringify(review.captures)),
        results
    };
    if (new TextEncoder().encode(JSON.stringify(assessment)).length > 80 * 1024)
        throw new ApiError(
            400,
            'La captura supera el límite técnico de 80 KB. No se ha enviado ni descartado ningún dato; reduce el tamaño antes de volver a revisar.'
        );
    const input = {
        occurredAt: toInstant(review.info.occurredAt),
        reason: review.info.reason,
        notes: review.info.notes || null,
        patientUpdatedAt: review.patientUpdatedAt,
        clientRequestId: review.clientRequestId,
        assessment
    };
    if (new TextEncoder().encode(JSON.stringify(input)).length > 95 * 1024)
        throw new ApiError(
            400,
            'La captura y las notas superan el límite técnico del envío. No se ha enviado ni descartado ningún dato.'
        );
    return input;
}
export const saveCompleteConsultation = (
    patientId: string,
    input: CompleteConsultationInput
) =>
    apiRequest<ApiConsultation>(
        `/patients/${encodeURIComponent(patientId)}/consultations`,
        { method: 'POST', body: JSON.stringify(input) }
    );
