import { createRef, useRef, useState, type SyntheticEvent } from 'react';
import type { ArrayFieldApi, FormApi, FormState } from 'informed';
import {
    buildMenuReport,
    emptyMenu,
    menuMeals,
    reviewMenu,
    type MenuMealId
} from './menuModel';
import type { ReportModel } from '../PdfReportDocument/reportModel';

export function useDailyMenu(patient: { name?: string; birthDate: string }) {
    const formApiRef = useRef<FormApi | null>(null);
    const [arrayRefs] = useState(
        () =>
            Object.fromEntries(
                menuMeals.map((meal) => [meal.id, createRef<ArrayFieldApi>()])
            ) as Record<MenuMealId, { current: ArrayFieldApi | null }>
    );
    const [initialValues] = useState(() => ({ menu: emptyMenu() }));
    const [preview, setPreview] = useState<ReportModel | null>(null);
    const [error, setError] = useState('');
    const [open, setOpen] = useState(false);
    const handleToggle = (event: SyntheticEvent<HTMLDetailsElement>) =>
        setOpen(event.currentTarget.open);
    const handleSubmit = ({ values }: FormState) => {
        try {
            setPreview(buildMenuReport(reviewMenu(values.menu), patient));
            setError('');
        } catch {
            setError(
                'Revisa los datos del menú y del paciente antes de exportar. No se ha guardado información.'
            );
        }
    };
    const fillDevRows = () => {
        if (!import.meta.env.DEV) return 0;
        const api = formApiRef.current;
        let count = 0;
        for (const { id, label } of menuMeals) {
            const rows = api?.getValue(`menu.meals.${id}.preparations`);
            if (
                api?.getValue(`menu.meals.${id}.status`) === 'included' &&
                (rows == null || (Array.isArray(rows) && rows.length === 0)) &&
                arrayRefs[id].current
            ) {
                arrayRefs[id].current.addWithInitialValue({
                    name: `Preparación ficticia del menú · ${label}`,
                    quantity: '1',
                    unit: 'porción de ejemplo',
                    instructions: 'Ejemplo de interfaz, no indicación clínica.',
                    substitutions: ''
                });
                count++;
            }
        }
        return count;
    };
    return {
        formApiRef,
        initialValues,
        arrayRefs,
        fillDevRows,
        open,
        handleToggle,
        preview,
        error,
        handleSubmit,
        closePreview: () => setPreview(null)
    };
}
