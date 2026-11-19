import { asRecord, cleanRecallText } from '../DietaryRecall/recallModel';
import { positiveDecimal } from '../Anthropometry/anthropometryCalculations';
import type { ReportModel } from '../PdfReportDocument/reportModel';

// Tiempos propios de la prescripción: no se importan filas ni alimentos del R24.
export const menuMeals = [
    { id: 'breakfast', label: 'Desayuno' },
    { id: 'firstSnack', label: 'Primera colación' },
    { id: 'lunch', label: 'Comida' },
    { id: 'secondSnack', label: 'Segunda colación' },
    { id: 'dinner', label: 'Cena' }
] as const;
export type MenuMealId = (typeof menuMeals)[number]['id'];
export interface MenuPreparation {
    name: string;
    quantity: string;
    unit: string;
    instructions: string;
    substitutions: string;
}
export interface MenuMeal {
    status: string;
    time: string;
    preparations: MenuPreparation[];
}
export interface MenuData {
    date: string;
    professional: string;
    recommendations: string;
    nextReview: string;
    meals: Record<MenuMealId, MenuMeal>;
}
export const emptyMenuPreparation = (): MenuPreparation => ({
    name: '',
    quantity: '',
    unit: '',
    instructions: '',
    substitutions: ''
});
export function emptyMenu(): MenuData {
    return {
        date: '',
        professional: '',
        recommendations: '',
        nextReview: '',
        meals: Object.fromEntries(
            menuMeals.map((meal) => [
                meal.id,
                { status: '', time: '', preparations: [] } as MenuMeal
            ])
        ) as MenuData['meals']
    };
}
export function reviewMenu(raw: unknown): MenuData {
    const source = asRecord(raw);
    const meals = asRecord(source.meals);
    return {
        date: cleanRecallText(source.date),
        professional: cleanRecallText(source.professional),
        recommendations: cleanRecallText(source.recommendations),
        nextReview: cleanRecallText(source.nextReview),
        meals: Object.fromEntries(
            menuMeals.map(({ id }) => {
                const meal = asRecord(meals[id]);
                const included = meal.status === 'included';
                return [
                    id,
                    {
                        status: cleanRecallText(meal.status),
                        time: included ? cleanRecallText(meal.time) : '',
                        preparations:
                            included && Array.isArray(meal.preparations)
                                ? meal.preparations.map((item) => {
                                      const row = asRecord(item);
                                      return Object.fromEntries(
                                          Object.keys(
                                              emptyMenuPreparation()
                                          ).map((key) => [
                                              key,
                                              cleanRecallText(row[key])
                                          ])
                                      ) as unknown as MenuPreparation;
                                  })
                                : []
                    }
                ];
            })
        ) as MenuData['meals']
    };
}
export function validMenuDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.slice(0, 4) === '0000')
        return false;
    const date = new Date(`${value}T12:00:00Z`);
    return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}
const lengthError = (value: unknown, limit: number) =>
    cleanRecallText(value).length > limit
        ? `Usa hasta ${limit} caracteres.`
        : undefined;
export function validateMenu(values: Record<string, unknown>) {
    const menu = asRecord(values.menu);
    const date = cleanRecallText(menu.date);
    const nextReview = cleanRecallText(menu.nextReview);
    const errors: Record<string, unknown> = {};
    if (!validMenuDate(date))
        errors.date = 'Captura una fecha válida para el menú diario.';
    if (
        nextReview &&
        (!validMenuDate(nextReview) ||
            (validMenuDate(date) && nextReview < date))
    )
        errors.nextReview =
            'La próxima revisión debe ser una fecha válida igual o posterior al menú.';
    for (const [key, limit] of [
        ['professional', 100],
        ['recommendations', 3000]
    ] as const) {
        const error = lengthError(menu[key], limit);
        if (error) errors[key] = error;
    }
    const meals = asRecord(menu.meals);
    const mealErrors: Record<string, unknown> = {};
    const anyIncluded = menuMeals.some(
        ({ id }) => asRecord(meals[id]).status === 'included'
    );
    for (const { id } of menuMeals) {
        const meal = asRecord(meals[id]);
        const error: Record<string, unknown> = {};
        if (!['included', 'notIncluded'].includes(String(meal.status)))
            error.status = 'Indica si este tiempo se incluye en el menú.';
        else if (!anyIncluded && id === 'breakfast')
            error.status =
                'Incluye al menos un tiempo con preparaciones en el menú.';
        if (meal.status === 'included') {
            const time = cleanRecallText(meal.time);
            if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
                error.time = 'Usa un horario válido (HH:mm).';
            const rows = Array.isArray(meal.preparations)
                ? meal.preparations
                : [];
            if (!rows.length)
                error.status =
                    'Agrega al menos una preparación o indica que el tiempo no se incluye.';
            const rowErrors = rows.map((item) => {
                const row = asRecord(item);
                const entry: Record<string, string> = {};
                for (const [key, limit] of [
                    ['name', 150],
                    ['unit', 40],
                    ['instructions', 1000],
                    ['substitutions', 1000]
                ] as const) {
                    const error = lengthError(row[key], limit);
                    if (error) entry[key] = error;
                    else if (
                        ['name', 'unit'].includes(key) &&
                        !cleanRecallText(row[key])
                    )
                        entry[key] = 'Completa este dato del menú.';
                }
                if (
                    cleanRecallText(row.quantity).length > 12 ||
                    positiveDecimal(row.quantity) === null
                )
                    entry.quantity =
                        'Ingresa una cantidad mayor que cero, con punto o coma decimal.';
                return entry;
            });
            if (rowErrors.some((entry) => Object.keys(entry).length))
                error.preparations = rowErrors;
        }
        if (Object.keys(error).length) mealErrors[id] = error;
    }
    if (Object.keys(mealErrors).length) errors.meals = mealErrors;
    return Object.keys(errors).length ? { menu: errors } : {};
}

export function buildMenuReport(
    raw: MenuData,
    patient: { name?: string; birthDate: string }
): ReportModel {
    // Guard final independiente del formulario: un borrador inválido no es exportable.
    if (
        Object.keys(validateMenu({ menu: raw })).length ||
        !patient.name?.trim() ||
        !validMenuDate(patient.birthDate)
    )
        throw new Error('Menú o paciente sin datos válidos para exportar');
    const data = reviewMenu(raw);
    return {
        kind: 'menu',
        title: 'Menú diario · Borrador de prescripción',
        patient: patient.name.trim(),
        birthDate: patient.birthDate,
        referenceDate: data.date,
        referenceLabel: 'Fecha del menú',
        professional: data.professional,
        fileName: `nutriline-menu-diario-${data.date}-borrador.pdf`,
        point: null,
        sections: [
            {
                title: 'Indicaciones para este día',
                paragraphs: [
                    'Menú capturado manualmente, independiente del recordatorio de consumo (R24). Cantidades por preparación o alimento tal como fueron indicadas, sin equivalencias ni nutrientes inferidos. Las sustituciones solo aplican donde se hayan escrito explícitamente.'
                ]
            },
            ...menuMeals.map(({ id, label }) => {
                const meal = data.meals[id];
                return {
                    title: `${label}${meal.time ? ` · ${meal.time}` : ''}`,
                    paragraphs:
                        meal.status === 'included'
                            ? []
                            : [
                                  'No incluido en este menú. No describe el consumo del paciente.'
                              ],
                    rows: meal.preparations.map((row) => ({
                        label: row.name,
                        value: `${row.quantity} ${row.unit}${row.instructions ? `\nPreparación / indicaciones: ${row.instructions}` : ''}${row.substitutions ? `\nSustituciones indicadas: ${row.substitutions}` : '\nSin sustituciones indicadas.'}`
                    }))
                };
            }),
            {
                title: 'Recomendaciones',
                paragraphs: [
                    data.recommendations ||
                        'Sin recomendaciones adicionales registradas.'
                ]
            },
            {
                title: 'Seguimiento',
                paragraphs: [
                    data.nextReview
                        ? `Próxima revisión propuesta: ${data.nextReview}`
                        : 'Próxima revisión no registrada. No se ha agendado una cita.'
                ]
            }
        ]
    };
}
