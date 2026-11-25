import { emptyMenu, menuMeals } from './menuModel';

export function menuTestFixture() {
    const data = emptyMenu();
    data.date = '2026-11-13';
    data.professional = 'Profesional ficticio';
    data.recommendations =
        'Recomendación ficticia para pruebas, sin aprobación clínica.';
    data.nextReview = '2026-11-20';
    for (const { id } of menuMeals)
        data.meals[id] = { status: 'notIncluded', time: '', preparations: [] };
    data.meals.breakfast = {
        status: 'included',
        time: '08:30',
        preparations: [
            {
                name: 'Preparación ficticia independiente',
                quantity: '1,5',
                unit: 'taza',
                instructions: 'Instrucción ficticia.',
                substitutions: 'Alternativa ficticia: 1 pieza, solo ejemplo.'
            }
        ]
    };
    return data;
}
