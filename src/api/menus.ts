import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from './client';
import { ApiError } from './errors';
import type { ApiPage } from './clinical';
import {
    menuMeals,
    menuEntries,
    validateMenu,
    type MenuData
} from '../components/DailyMenu/menuModel';
import type { ReportModel } from '../components/PdfReportDocument/reportModel';
import { buildMenuReport } from '../components/DailyMenu/menuModel';

export interface MenuSummary {
    id: string;
    patientId: string;
    date: string;
    revision: number;
    createdAt: string;
    updatedAt: string;
}
export interface SavedMenu {
    id: string;
    patientId: string;
    schemaVersion: number;
    revision: number;
    currentRevision: number;
    createdAt: string;
    updatedAt: string;
    revisionCreatedAt: string;
    menu: MenuData;
    patientSnapshot: {
        id: string;
        fullName: string;
        birthDate: string;
        updatedAt: string;
    };
    professionalSnapshot: { id: string; displayName: string; timezone: string };
}
export interface MenuInput {
    schemaVersion: 3;
    clientRequestId: string;
    patientUpdatedAt: string;
    menu: MenuData;
    expectedRevision?: number;
}
export const menusKey = (account: string, patient: string) =>
    ['account', account, 'patient', patient, 'menus'] as const;
export const menusQuery = (account: string, patient: string, page: number) =>
    queryOptions({
        queryKey: [...menusKey(account, patient), page],
        queryFn: ({ signal }) =>
            apiRequest<ApiPage<MenuSummary>>(
                `/patients/${encodeURIComponent(patient)}/menus?page=${page}&pageSize=5`,
                { signal }
            ),
        enabled: Boolean(account && patient)
    });
export const menuQuery = (account: string, id: string, revision?: number) =>
    queryOptions({
        queryKey: ['account', account, 'menu', id, revision ?? 'latest'],
        queryFn: async ({ signal }) => {
            const saved = await apiRequest<SavedMenu>(
                `/menus/${encodeURIComponent(id)}${revision ? `/revisions/${revision}` : ''}`,
                { signal }
            );
            assertSavedMenu(saved);
            if (saved.id !== id || (revision && saved.revision !== revision))
                throw new ApiError(
                    422,
                    'La respuesta no corresponde al menú o revisión solicitado.'
                );
            return saved;
        },
        enabled: Boolean(account && id)
    });
export async function saveMenu(patient: string, input: MenuInput, id?: string) {
    const saved = await apiRequest<SavedMenu>(
        id
            ? `/menus/${encodeURIComponent(id)}`
            : `/patients/${encodeURIComponent(patient)}/menus`,
        { method: id ? 'PATCH' : 'POST', body: JSON.stringify(input) }
    );
    // A malformed success may still have committed. Treat it as uncertain, never
    // as a rejected write that can be safely replaced with a different payload.
    try {
        assertSavedMenu(saved);
        if (
            saved.patientId !== patient ||
            (id && saved.id !== id) ||
            saved.revision !== (input.expectedRevision ?? 0) + 1
        )
            throw new Error('Respuesta no verificable');
    } catch {
        throw new Error(
            'No se pudo verificar la respuesta del guardado del menú.'
        );
    }
    return saved;
}

// Preserve excluded rows, whitespace and decimal strings. reviewMenu is ONLY for presentation.
export function captureMenu(raw: unknown): MenuData {
    const clone = structuredClone(raw) as MenuData;
    if (Object.keys(validateMenu({ menu: clone })).length)
        throw new Error('Revisa los campos del menú antes de continuar.');
    if (clone.date < '1000-01-01')
        throw new Error('La fecha mínima del menú guardado es 1000-01-01.');
    for (const { id, label } of menuEntries(clone)) {
        const meal = clone.meals[id];
        meal.label = label;
        meal.status ||= 'notIncluded';
        meal.time ??= '';
        meal.preparations ??= [];
        if (meal.preparations.length > 50)
            throw new Error(
                'Usa hasta 50 preparaciones por tiempo. No se truncará ninguna fila.'
            );
        for (const row of meal.preparations) {
            if (Array.isArray(row.ingredients) && row.ingredients.length === 0)
                delete row.ingredients;
            for (const field of ['instructions', 'substitutions'] as const) {
                if (
                    (row as unknown as Record<string, unknown>)[
                        `${field}Enabled`
                    ] === false
                )
                    row[field] = '';
                delete (row as unknown as Record<string, unknown>)[
                    `${field}Enabled`
                ];
            }
            for (const key of [
                'name',
                'quantity',
                'unit',
                'instructions',
                'substitutions'
            ] as const)
                row[key] ??= '';
        }
    }
    clone.professional ??= '';
    clone.recommendations ??= '';
    clone.nextReview ??= '';
    if (new TextEncoder().encode(JSON.stringify(clone)).length > 80 * 1024)
        throw new Error(
            'El menú supera 80 KB. No se truncará ninguna captura.'
        );
    return clone;
}
function assertSavedMenu(saved: SavedMenu) {
    if (
        !saved ||
        ![1, 2, 3].includes(saved.schemaVersion) ||
        saved.patientSnapshot?.id !== saved.patientId ||
        !saved.patientSnapshot?.fullName ||
        !Number.isInteger(saved.revision) ||
        saved.revision < 1 ||
        !Number.isInteger(saved.currentRevision) ||
        saved.currentRevision < saved.revision ||
        !saved.professionalSnapshot?.displayName ||
        !saved.menu ||
        (saved.schemaVersion === 1 &&
            (Object.keys(saved.menu.meals ?? {}).length !== 5 ||
                menuMeals.some(({ id }) => !saved.menu.meals[id]))) ||
        (saved.schemaVersion >= 2 &&
            Object.values(saved.menu.meals ?? {}).some(
                (meal) => !meal.label?.trim()
            )) ||
        Object.keys(validateMenu({ menu: saved.menu })).length
    )
        throw new ApiError(
            422,
            'Versión, captura o identidad del menú no compatible. No se mostrará ni exportará un reporte parcial.'
        );
}
export function buildSavedMenuReport(saved: SavedMenu): ReportModel {
    assertSavedMenu(saved);
    const model = buildMenuReport(saved.menu, {
        name: saved.patientSnapshot.fullName,
        birthDate: saved.patientSnapshot.birthDate
    });
    model.title = 'Menú diario guardado';
    model.professional = saved.professionalSnapshot.displayName;
    model.fileName = `nutriline-menu-${saved.id.replace(/[^a-zA-Z0-9-]/g, '_')}-r${saved.revision}.pdf`;
    model.persistedMenu = {
        id: saved.id,
        provenance: `Revisión ${saved.revision} · ${saved.revisionCreatedAt}`
    };
    model.sections.unshift({
        title: 'Registro y procedencia',
        paragraphs: [
            `Menú: ${saved.id} · Paciente: ${saved.patientId} · Revisión: ${saved.revision} · Registrada: ${saved.revisionCreatedAt}`,
            `Cuenta responsable al guardar: ${saved.professionalSnapshot.displayName} · Zona: ${saved.professionalSnapshot.timezone}. No es firma ni aprobación clínica.`,
            `Nombre mostrado capturado manualmente: ${saved.menu.professional || 'No registrado'}. No acredita identidad.`,
            'Copia de esta revisión persistida. Sin cálculos ni equivalencias inferidas. Datos ficticios. No crea ni modifica R24, consulta o cita. Los borradores excluidos se conservan en el registro pero no se presentan como indicaciones.'
        ]
    });
    return model;
}
