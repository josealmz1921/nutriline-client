import { describe, expect, it } from 'vitest';
import {
    buildMenuReport,
    emptyMenu,
    reviewMenu,
    validateMenu,
    validMenuDate
} from './menuModel';
import { menuTestFixture } from './menuTestFixtures';

const patient = { name: 'Paciente ficticio', birthDate: '1994-08-14' };
describe('Menú diario independiente', () => {
    it('normaliza tiempos sin agregar como excluidos y exige al menos uno incluido', () => {
        const data = emptyMenu();
        data.date = '2026-11-13';
        expect(validateMenu({ menu: data })).toHaveProperty('menu.mealList');
        data.meals.breakfast = menuTestFixture().meals.breakfast;
        expect(validateMenu({ menu: data })).toEqual({});
        expect(reviewMenu(data).meals.dinner).toBeUndefined();
    });
    it('comienza vacío y requiere fecha, decisiones explícitas y al menos un tiempo', () => {
        const data = emptyMenu();
        expect(
            Object.values(data.meals).every(
                (meal) => !meal.status && !meal.preparations.length
            )
        ).toBe(true);
        expect(validateMenu({ menu: data })).toHaveProperty('menu.date');
        data.date = '2026-11-13';
        for (const meal of Object.values(data.meals))
            meal.status = 'notIncluded';
        expect(validateMenu({ menu: data })).toHaveProperty('menu.mealList');
    });
    it('valida cantidades, unidad, preparación y horario solo de los tiempos incluidos', () => {
        const data = menuTestFixture();
        expect(validateMenu({ menu: data })).toEqual({});
        data.meals.breakfast.time = '25:00';
        data.meals.breakfast.preparations[0] = {
            name: '',
            quantity: '0',
            unit: '',
            instructions: '',
            substitutions: ''
        };
        const errors = validateMenu({ menu: data });
        expect(errors).toHaveProperty('menu.meals.breakfast.time');
        for (const field of ['name', 'quantity', 'unit'])
            expect(errors).toHaveProperty(
                `menu.meals.breakfast.preparations.0.${field}`
            );
        data.meals.lunch = { status: 'included', time: '', preparations: [] };
        expect(validateMenu({ menu: data })).toHaveProperty(
            'menu.meals.lunch.status'
        );
    });
    it('rechaza fechas inexistentes y revisión anterior; los opcionales pueden quedar vacíos', () => {
        expect(validMenuDate('2026-02-29')).toBe(false);
        expect(validMenuDate('2028-02-29')).toBe(true);
        const data = menuTestFixture();
        data.nextReview = '2026-11-12';
        expect(validateMenu({ menu: data })).toHaveProperty('menu.nextReview');
        data.nextReview = '';
        data.professional = '';
        data.recommendations = '';
        data.meals.breakfast.time = '';
        expect(validateMenu({ menu: data })).toEqual({});
    });
    it('excluye borradores no incluidos sin mutar el origen ni inventar nutrientes o equivalencias', () => {
        const data = menuTestFixture();
        data.meals.dinner.preparations = [
            {
                name: 'BORRADOR OCULTO',
                quantity: '0',
                unit: '',
                instructions: '',
                substitutions: ''
            }
        ];
        data.meals.dinner.time = '88:00';
        const before = JSON.stringify(data);
        const report = buildMenuReport(data, patient);
        expect(JSON.stringify(data)).toBe(before);
        expect(reviewMenu(data).meals.dinner.preparations).toEqual([]);
        expect(JSON.stringify(report)).not.toContain('BORRADOR OCULTO');
        expect(
            report.sections.find((section) =>
                section.title.startsWith('Desayuno')
            )?.rows?.[0].value
        ).toContain('1,5 taza');
        expect(report.kind).toBe('menu');
        expect(report.point).toBeNull();
        expect(
            report.sections.some((section) =>
                section.title.includes('Nutrientes')
            )
        ).toBe(false);
    });
    it('bloquea exportaciones inválidas y nombres/datos de paciente ausentes', () => {
        expect(() => buildMenuReport(emptyMenu(), patient)).toThrow();
        expect(() =>
            buildMenuReport(menuTestFixture(), { birthDate: '' })
        ).toThrow();
        const data = menuTestFixture();
        data.meals.breakfast.preparations[0].substitutions = 'x'.repeat(1001);
        expect(() => buildMenuReport(data, patient)).toThrow();
    });
});
