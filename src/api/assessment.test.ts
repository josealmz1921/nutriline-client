import { describe, expect, it } from 'vitest';
import { buildConsultationInput } from './assessment';
import { assessmentReview } from '../components/ApiConsultationRegistration/assessmentTestHelpers';
import {
    recallMeals,
    reviewRecall
} from '../components/DietaryRecall/recallModel';
import { reviewFormulas } from '../components/AssessmentFormulas/formulaModel';
import { validateConsultationDates } from '../components/ConsultationRegistration/consultationValidation';

describe('Contrato de evaluación completa', () => {
    it('omite fecha de medición solo cuando no se capturan medidas', () => {
        const review = assessmentReview();
        review.info.measuredAt = '';
        expect(() => buildConsultationInput(review)).toThrow(
            'fecha y hora de medición'
        );
        review.captures.anthropometry.measurementAvailability = 'notPerformed';
        review.context.measurements = review.captures.anthropometry;
        const input = buildConsultationInput(review);
        expect(input.assessment.measuredAt).toBeNull();
        expect(input.assessment.localTimes.measuredAt).toBeNull();
        expect(
            input.assessment.results
                .filter((row) => row.group === 'anthropometry')
                .every((row) => row.value === null)
        ).toBe(true);
    });
    it('preserva precisión, borradores excluidos y procedencia sin inventar ceros', () => {
        const review = assessmentReview();
        const input = buildConsultationInput(review);
        expect(input.assessment.captures).toEqual(review.captures);
        expect(input.assessment.captures.anthropometry.weight).toBe('70,1234');
        expect(input.assessment.results).toHaveLength(47);
        expect(
            input.assessment.results
                .filter((row) => row.group !== 'anthropometry')
                .every((row) => row.value === null)
        ).toBe(true);
        expect(input.assessment.resultsOrigin).toBe('client-snapshot');
        expect(input.assessment.clinicalApproval).toBe(false);
        expect(input.notes).toBeNull();
        expect(input).not.toHaveProperty('menu');
    });
    it('una copia no cambia al editar las capturas originales y los reintentos son idénticos', () => {
        const review = assessmentReview();
        const first = buildConsultationInput(review);
        expect(buildConsultationInput(review)).toEqual(first);
        review.captures.anthropometry.weight = '90';
        expect(first.assessment.captures.anthropometry.weight).toBe('70,1234');
    });
    it('convierte horarios locales a instantes sin cambiar el día ni la zona declarada', () => {
        const review = assessmentReview();
        const input = buildConsultationInput(review);
        expect(input.occurredAt).toBe(
            new Date(review.info.occurredAt).toISOString()
        );
        expect(input.assessment.localTimes.measuredAt).toBe(
            review.info.measuredAt
        );
        expect(input.assessment.timeZone).toBe(
            Intl.DateTimeFormat().resolvedOptions().timeZone
        );
    });
    it('permite cero R24 solo con cinco tiempos explícitamente sin consumo', () => {
        const review = assessmentReview();
        review.captures.recall = {
            availability: 'captured',
            meals: Object.fromEntries(
                recallMeals.map((row) => [row.id, { status: 'notConsumed' }])
            )
        };
        review.context.recall = reviewRecall(review.captures.recall);
        let input = buildConsultationInput(review);
        expect(
            input.assessment.results.find(
                (row) => row.group === 'recall' && row.id === 'energiaKcal'
            )?.value
        ).toBe(0);
        review.context.recall.meals.dinner.status = 'unavailable';
        input = buildConsultationInput(review);
        expect(
            input.assessment.results.find(
                (row) => row.group === 'recall' && row.id === 'energiaKcal'
            )?.value
        ).toBeNull();
    });
    it('los métodos pendientes y poblaciones no aplicables no obtienen resultados extrapolados', () => {
        const review = assessmentReview();
        review.formulas = reviewFormulas({
            availability: 'captured',
            referenceDate: '2026-11-05',
            population: 'generalAdult',
            sex: 'male',
            metabolicAuthor: 'valencia',
            exercise: '1.2',
            stress: 'none'
        });
        const results = buildConsultationInput(review).assessment.results;
        expect(
            results.find((row) => row.group === 'formulas' && row.id === 'bmr')
                ?.value
        ).toBeNull();
        expect(
            results.find(
                (row) => row.group === 'formulas' && row.id === 'expenditure'
            )?.value
        ).toBeNull();
    });
    it('rechaza versiones de paciente ausentes y cambios de zona sin enviar nada', () => {
        const review = assessmentReview();
        review.patientUpdatedAt = undefined;
        expect(() => buildConsultationInput(review)).toThrow(
            'Falta la versión'
        );
        const changed = assessmentReview();
        changed.context.evaluation!.timeZone = 'Zona/Ficticia';
        expect(() => buildConsultationInput(changed)).toThrow(
            'zona del dispositivo cambió'
        );
    });
    it('valida cronología antes de avanzar y de enviar', () => {
        expect(
            validateConsultationDates(
                {
                    occurredAt: '2999-01-01T10:30',
                    measuredAt: '2999-01-01T11:00'
                },
                '1990-01-01'
            )
        ).toHaveProperty('occurredAt');
        const review = assessmentReview();
        review.info.measuredAt = '2026-11-06T12:00';
        expect(() => buildConsultationInput(review)).toThrow(
            'Revisa las fechas'
        );
    });
});
