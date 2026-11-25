import { useField, useFieldState, type ArrayFieldApi } from 'informed';
import { useEffect, useRef, useState } from 'react';
import { emptyMenuPreparation } from '../DailyMenu/menuModel';
import { confirmRemoval } from '../Dialog/confirmRemoval';
import { hasMenuErrors } from '../DailyMenu/menuDisclosure';

export function useMenuMeal(id: string) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const { fieldState, fieldApi } = useField({
        name: `menu.meals.${id}.status`,
        inputRef: triggerRef
    });
    const included = fieldState.value === 'included';
    const meal = useFieldState(`menu.meals.${id}`);
    const preparations = useFieldState(`menu.meals.${id}.preparations`);
    const count = Array.isArray(preparations.value)
        ? preparations.value.length
        : 0;
    const [expanded, setExpanded] = useState(count === 0);
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    const toggleIncluded = async () => {
        if (request.current) return;
        if (!included) {
            fieldApi.setValue('included');
            setExpanded(true);
            return;
        }
        const controller = new AbortController();
        request.current = controller;
        try {
            const confirmed = await confirmRemoval(
                '¿Quitar este tiempo de comida?',
                'Se quitará del menú, pero conservarás su borrador para agregarlo de nuevo después.',
                'Quitar del menú',
                controller.signal
            );
            if (confirmed && !controller.signal.aborted)
                fieldApi.setValue('notIncluded');
        } finally {
            if (request.current === controller) request.current = null;
        }
    };
    return {
        count,
        open: expanded || hasMenuErrors(meal.error),
        setExpanded,
        included,
        triggerRef,
        error: fieldState.error as string | undefined,
        toggleIncluded,
        addPreparation: (add: ArrayFieldApi['addWithInitialValue']) => {
            setExpanded(true);
            add(emptyMenuPreparation());
        }
    };
}
