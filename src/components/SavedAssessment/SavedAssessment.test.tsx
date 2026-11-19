import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import SavedAssessment from './SavedAssessment';
import { buildConsultationInput } from '../../api/assessment';
import type { ServerCalculations } from '../../api/assessment';
import {
    assessmentPatient,
    assessmentReview
} from '../ApiConsultationRegistration/assessmentTestHelpers';

afterEach(cleanup);
const server = (): ServerCalculations => ({
    engineVersion: 'nutriline-server-assessment-1',
    catalogVersion: 'legacy-six-foods-1',
    resultsOrigin: 'server',
    clinicalApproval: false,
    calculatedAt: '2026-11-05T10:30:00.000Z',
    inputsHash: 'fictitious-hash',
    arithmetic: 'IEEE-754 binary64',
    results: [
        {
            group: 'anthropometry',
            id: 'bmi',
            label: 'IMC numérico',
            unit: 'kg/m²',
            value: 24.123456,
            detail: 'Resultado persistido del servidor.',
            methodCode: 'anthropometry:bmi',
            methodVersion: '1',
            status: 'calculated'
        }
    ]
});
it('presenta zona y medición legibles conservando exactamente la captura original', () => {
    const input = buildConsultationInput(assessmentReview());
    input.assessment.timeZone = 'America/Mexico_City';
    input.assessment.localTimes.measuredAt = '2026-11-05T10:15';
    const data = {
        ...input.assessment,
        patientSnapshot: {
            id: assessmentPatient.id,
            fullName: 'Paciente ficticio',
            birthDate: assessmentPatient.birthDate,
            updatedAt: assessmentPatient.updatedAt
        }
    };
    const original = structuredClone(data);
    const { container } = render(<SavedAssessment data={data} />);
    expect(screen.getByText('Zona horaria')).toBeTruthy();
    expect(screen.getByText('Ciudad de México').getAttribute('title')).toBe(
        'America/Mexico_City'
    );
    expect(screen.getByText('Fecha y hora de medición')).toBeTruthy();
    expect(screen.getByText('5 de noviembre de 2026, 10:15 h')).toBeTruthy();
    expect(container.querySelector('time')?.getAttribute('datetime')).toBe(
        '2026-11-05T10:15'
    );
    expect(data).toEqual(original);
});
it('da prioridad al cálculo persistido del servidor, no al snapshot ni al recalculado local', () => {
    const input = buildConsultationInput(assessmentReview());
    input.assessment.results.find(
        (row) => row.group === 'anthropometry' && row.id === 'bmi'
    )!.value = 99.888;
    render(
        <SavedAssessment
            data={{
                ...input.assessment,
                serverCalculations: server(),
                patientSnapshot: {
                    id: assessmentPatient.id,
                    fullName: 'Paciente ficticio',
                    birthDate: assessmentPatient.birthDate,
                    updatedAt: assessmentPatient.updatedAt
                }
            }}
        />
    );
    expect(screen.getByText('24.123456 kg/m²')).toBeTruthy();
    expect(screen.queryByText('99.888 kg/m²')).toBeNull();
    expect(
        screen.getByText(/Resultados calculados por el servidor al guardar/)
    ).toBeTruthy();
    expect(screen.getByText(/No constituyen aprobación clínica/)).toBeTruthy();
    expect(screen.getByText(/Hash de entradas: fictitious-hash/)).toBeTruthy();
});
it('una versión desconocida no cae silenciosamente a resultados del cliente', () => {
    const input = buildConsultationInput(assessmentReview());
    input.assessment.results.find(
        (row) => row.group === 'anthropometry' && row.id === 'bmi'
    )!.value = 99.888;
    render(
        <SavedAssessment
            data={{
                ...input.assessment,
                serverCalculations: {
                    ...server(),
                    engineVersion: 'future-server-2'
                },
                patientSnapshot: {
                    id: assessmentPatient.id,
                    fullName: 'Paciente ficticio',
                    birthDate: assessmentPatient.birthDate,
                    updatedAt: assessmentPatient.updatedAt
                }
            }}
        />
    );
    expect(screen.getByRole('alert').textContent).toContain(
        'no admite la versión'
    );
    expect(screen.queryByText('99.888 kg/m²')).toBeNull();
    expect(screen.queryByText('24.123456 kg/m²')).toBeNull();
});
it('muestra la instantánea guardada sin recalcularla ni atribuirla al servidor', () => {
    const input = buildConsultationInput(assessmentReview());
    input.assessment.symptoms = [];
    const bmi = input.assessment.results.find(
        (row) => row.group === 'anthropometry' && row.id === 'bmi'
    )!;
    bmi.value = 23.456789;
    const { container } = render(
        <SavedAssessment
            data={{
                ...input.assessment,
                patientSnapshot: {
                    id: assessmentPatient.id,
                    fullName: 'Nombre histórico ficticio',
                    birthDate: assessmentPatient.birthDate,
                    updatedAt: assessmentPatient.updatedAt
                }
            }}
        />
    );
    expect(screen.getByText(/Nombre histórico ficticio/)).toBeTruthy();
    expect(screen.getByText('23.456789 kg/m²')).toBeTruthy();
    expect(screen.getByText(/no recalculados al abrir/)).toBeTruthy();
    expect(
        screen.getByText('No registrados; no confirma ausencia.')
    ).toBeTruthy();
    expect(container.querySelector('details pre')?.textContent).toContain(
        'inválido excluido'
    );
    expect(screen.getByText(/Resultados no disponibles/)).toBeTruthy();
});
