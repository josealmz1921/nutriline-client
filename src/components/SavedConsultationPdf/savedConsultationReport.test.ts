import { describe, expect, it } from 'vitest';
import { buildSavedConsultationReport } from './savedConsultationReport';
import { savedConsultationFixture } from './savedConsultationTestFixtures';

describe('PDF de consulta persistida, sin recálculo', () => {
    it('usa identidad histórica, contexto y resultados persistidos del servidor', () => {
        const consultation = savedConsultationFixture();
        const before = JSON.stringify(consultation);
        const model = buildSavedConsultationReport(consultation);
        const content = JSON.stringify(model);
        expect(model.patient).toBe('Nombre histórico Álvarez');
        expect(model.birthDate).toBe('1990-01-01');
        expect(model.referenceDate).toContain(
            '5 de noviembre de 2026, 10:30 h (Ciudad de México)'
        );
        expect(model.fileName).toBe(
            'nutriline-consulta-synthetic-consultation.pdf'
        );
        expect(content).toContain('24.123456 kg/m²');
        expect(content).not.toContain('99.876543');
        expect(content).toContain('70,1234 kg');
        expect(content).toContain('22.90 kg/m2');
        expect(content).toContain('Interpretación manual ficticia');
        expect(content).toContain('Fuente declarada no validada');
        expect(content).toContain('Laboratorio ficticio');
        expect(content).toContain('Valor: 0');
        expect(content).toContain('Subtotal conocido: 55');
        expect(content).toContain('Sin consumo (declarado)');
        expect(content).not.toContain('Borrador excluido secreto');
        expect(model.point).toEqual({ x: 1.25, y: -2.5 });
        expect(JSON.stringify(consultation)).toBe(before);
        consultation.assessment!.serverCalculations!.results[0].value = 11;
        consultation.notes = 'Modificación posterior';
        expect(JSON.stringify(model)).toBe(content);
    });
    it('no exporta borradores excluidos como hallazgos ni interpreta ausencia como cero', () => {
        const c = savedConsultationFixture();
        for (const section of Object.values(c.assessment!.captures))
            section.availability = 'unavailable';
        c.assessment!.captures.anthropometry.measurementAvailability =
            'notPerformed';
        c.assessment!.serverCalculations!.results =
            c.assessment!.serverCalculations!.results.map((row) => ({
                ...row,
                value: null,
                subtotal: null,
                status: 'excluded'
            }));
        const model = buildSavedConsultationReport(c);
        const content = JSON.stringify(model);
        expect(content).not.toContain('70,1234 kg');
        expect(content).not.toContain('Laboratorio ficticio');
        expect(content).not.toContain('Interpretación manual ficticia');
        expect(content).not.toContain('Actividad ficticia');
        expect(content).toContain('Sin resultado');
        expect(model.point).toBeNull();
    });
    it('exporta la instantánea histórica del cliente sin atribuirla al servidor', () => {
        const c = savedConsultationFixture();
        delete c.assessment!.serverCalculations;
        const model = buildSavedConsultationReport(c);
        expect(JSON.stringify(model)).toContain('99.876543 kg/m²');
        expect(model.persistedConsultation!.provenance).toContain(
            'No verificada por servidor'
        );
        expect(JSON.stringify(model)).not.toContain('24.123456');
        expect(model.point).toBeNull();
    });
    it('exporta contratos mínimos sin inventar nombre, secciones o fórmulas', () => {
        const c = savedConsultationFixture();
        delete c.assessment;
        c.assessmentVersion = null;
        c.anthropometry = {
            measuredAt: c.occurredAt,
            weightKg: '70.000',
            heightCm: '175.000',
            waistCm: null,
            hipCm: null
        };
        const model = buildSavedConsultationReport(c);
        expect(model.patient).toBe('Paciente · synthetic-patient');
        expect(model.birthDate).toContain('No registrado');
        expect(JSON.stringify(model)).toContain('70.000 kg');
        expect(JSON.stringify(model)).toContain('No registrada');
        expect(
            model.sections.some((section) => section.title === 'Bioquímica')
        ).toBe(false);
        expect(model.point).toBeNull();
    });
    it('bloquea versiones desconocidas, identidad incoherente y resultados incompletos/duplicados', () => {
        const c = savedConsultationFixture();
        c.assessment!.serverCalculations!.engineVersion = 'future-2';
        expect(() => buildSavedConsultationReport(c)).toThrow(
            'versión del motor'
        );
        c.assessment!.serverCalculations!.engineVersion =
            'nutriline-server-assessment-1';
        c.assessment!.patientSnapshot.id = 'otro-paciente';
        expect(() => buildSavedConsultationReport(c)).toThrow(
            'identidad histórica'
        );
        c.assessment!.patientSnapshot.id = c.patientId;
        c.assessment!.serverCalculations!.results.pop();
        expect(() => buildSavedConsultationReport(c)).toThrow('incompletos');
        const d = savedConsultationFixture();
        d.assessment!.serverCalculations!.results[1] = {
            ...d.assessment!.serverCalculations!.results[0]
        };
        expect(() => buildSavedConsultationReport(d)).toThrow(
            'no es compatible'
        );
        const e = savedConsultationFixture();
        e.assessmentVersion = 2;
        expect(() => buildSavedConsultationReport(e)).toThrow(
            'versión de esta evaluación'
        );
        e.assessmentVersion = 0;
        expect(() => buildSavedConsultationReport(e)).toThrow(
            'versión de esta evaluación'
        );
        const f = savedConsultationFixture();
        f.assessment!.captures.anthropometry.measurementAvailability =
            'unavailable';
        expect(() => buildSavedConsultationReport(f)).toThrow(
            'incompatibles con las exclusiones'
        );
    });
});
