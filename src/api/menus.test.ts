import { describe, expect, it } from 'vitest';
import { captureMenu, buildSavedMenuReport } from './menus';
import { savedMenuFixture } from '../components/ApiMenus/menuTestFixtures';
describe('captura y PDF del menú persistido', () => {
    it('conserva precisión, espacios y borradores excluidos sin mutar el formulario', () => {
        const saved = savedMenuFixture();
        saved.menu.meals.breakfast.preparations[0].name = ' Avena ';
        const captured = captureMenu(saved.menu);
        expect(captured).toEqual(saved.menu);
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
        saved.schemaVersion = 2;
        expect(() => buildSavedMenuReport(saved)).toThrow('no compatible');
        saved.schemaVersion = 1;
        saved.patientSnapshot.id = 'otro';
        expect(() => buildSavedMenuReport(saved)).toThrow('no compatible');
        saved.patientSnapshot.id = saved.patientId;
        saved.menu.date = '';
        expect(() => buildSavedMenuReport(saved)).toThrow();
        expect(() => captureMenu(saved.menu)).toThrow();
    });
});
