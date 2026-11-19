import type { SavedMenu } from '../../api/menus';
import { menuTestFixture } from '../DailyMenu/menuTestFixtures';
import { assessmentPatient } from '../ApiConsultationRegistration/assessmentTestHelpers';
export function savedMenuFixture(): SavedMenu {
    const menu = menuTestFixture();
    menu.meals.firstSnack.preparations = [
        {
            name: 'Borrador excluido secreto',
            quantity: '',
            unit: '',
            instructions: 'No indicado',
            substitutions: ''
        }
    ];
    return {
        id: 'synthetic-menu',
        patientId: assessmentPatient.id,
        schemaVersion: 1,
        revision: 1,
        currentRevision: 1,
        createdAt: '2026-11-19T12:00:00.000Z',
        updatedAt: '2026-11-19T12:00:00.000Z',
        revisionCreatedAt: '2026-11-19T12:00:00.000Z',
        menu,
        patientSnapshot: {
            id: assessmentPatient.id,
            fullName: 'Nombre histórico ficticio',
            birthDate: '1980-01-01',
            updatedAt: assessmentPatient.updatedAt
        },
        professionalSnapshot: {
            id: 'profile',
            displayName: 'Responsable histórico',
            timezone: 'America/Mexico_City'
        }
    };
}
