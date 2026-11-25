import { describe, expect, it } from 'vitest';
import { captureMenu, buildSavedMenuReport } from './menus';
import { savedMenuFixture } from '../components/ApiMenus/menuTestFixtures';
import { menuEntries } from '../components/DailyMenu/menuModel';
describe('captura y PDF del menú persistido', () => {
    it('conserva ingredientes como instantáneas y los muestra en el PDF guardado', () => {
        const saved = savedMenuFixture();
        saved.schemaVersion = 3;
        saved.menu = captureMenu(saved.menu);
        saved.menu.meals.breakfast.preparations[0].ingredients = [
            {
                catalogId: '1231',
                catalogVersion: 'legacy-foods-2176-v1',
                name: 'Manzana',
                quantity: '0,5',
                unit: 'pieza'
            }
        ];
        expect(
            captureMenu(saved.menu).meals.breakfast.preparations[0].ingredients
        ).toEqual(saved.menu.meals.breakfast.preparations[0].ingredients);
        expect(JSON.stringify(buildSavedMenuReport(saved))).toContain(
            'Manzana: 0,5 pieza'
        );
        saved.menu.meals.breakfast.preparations[0].ingredients[0].quantity =
            '0';
        expect(() => captureMenu(saved.menu)).toThrow();
        expect(() => buildSavedMenuReport(saved)).toThrow();
    });
    it('conserva precisión, espacios y borradores excluidos sin mutar el formulario', () => {
        const saved = savedMenuFixture();
        saved.menu.meals.breakfast.preparations[0].name = ' Avena ';
        const captured = captureMenu(saved.menu);
        expect(captured.meals.breakfast.label).toBe('Desayuno');
        expect(captured.meals.firstSnack.preparations).toMatchObject(
            saved.menu.meals.firstSnack.preparations
        );
        expect(captured.meals.breakfast.preparations[0].quantity).toBe('1,5');
        captured.date = '2030-01-01';
        expect(saved.menu.date).not.toBe(captured.date);
    });
    it('exporta identidad histórica y una revisión fija, sin borradores excluidos', () => {
        const saved = savedMenuFixture();
        const report = buildSavedMenuReport(saved);
        expect(report.patient).toBe('Nombre histórico ficticio');
        expect(report.birthDate).toBe('1980-01-01');
        expect(report.professional).toBe('Responsable histórico');
        expect(report.persistedMenu?.provenance).toContain('Revisión 1');
        expect(report.fileName).toContain('-r1.pdf');
        expect(JSON.stringify(report)).not.toContain(
            'Borrador excluido secreto'
        );
        expect(JSON.stringify(report)).toContain('1,5 taza');
        saved.menu.recommendations = 'Cambio posterior';
        expect(JSON.stringify(report)).not.toContain('Cambio posterior');
    });
    it('bloquea versiones desconocidas, identidad incoherente y menú inválido', () => {
        const saved = savedMenuFixture();
        saved.schemaVersion = 4;
        expect(() => buildSavedMenuReport(saved)).toThrow('no compatible');
        saved.schemaVersion = 1;
        saved.patientSnapshot.id = 'otro';
        expect(() => buildSavedMenuReport(saved)).toThrow('no compatible');
        saved.patientSnapshot.id = saved.patientId;
        saved.menu.date = '';
        expect(() => buildSavedMenuReport(saved)).toThrow();
        expect(() => captureMenu(saved.menu)).toThrow();
    });
    it('admite tiempos personalizados en versión 2 y conserva su nombre en el PDF', () => {
        const saved = savedMenuFixture();
        saved.schemaVersion = 2;
        saved.menu.meals = Object.fromEntries(
            menuEntries(saved.menu).map(({ id, ...meal }) => [id, meal])
        );
        saved.menu.meals.training = {
            ...saved.menu.meals.breakfast,
            label: 'Después de entrenar'
        };
        expect(JSON.stringify(buildSavedMenuReport(saved))).toContain(
            'Después de entrenar'
        );
    });
    it('no envía campos visuales de switches ni textos desactivados', () => {
        const saved = savedMenuFixture();
        const row = saved.menu.meals.breakfast.preparations[0];
        Object.assign(row, {
            instructionsEnabled: false,
            substitutionsEnabled: true
        });
        const captured = captureMenu(saved.menu);
        expect(captured.meals.breakfast.preparations[0].instructions).toBe('');
        expect(captured.meals.breakfast.preparations[0].substitutions).toBe(
            row.substitutions
        );
        expect(captured.meals.breakfast.preparations[0]).not.toHaveProperty(
            'instructionsEnabled'
        );
        expect(captured.meals.breakfast.preparations[0]).not.toHaveProperty(
            'substitutionsEnabled'
        );
        expect(row.instructions).not.toBe('');
    });
});
