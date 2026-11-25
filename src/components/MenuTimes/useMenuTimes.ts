import { useField, useFormApi, useFormState } from 'informed';
import { menuEntries, type MenuData } from '../DailyMenu/menuModel';
import { useRef } from 'react';

export function useMenuTimes() {
    const api = useFormApi();
    const addRef = useRef<HTMLButtonElement>(null);
    const { fieldState, fieldApi } = useField({
        name: 'menu.meals',
        inputRef: addRef
    });
    const { values, errors } = useFormState();
    const meals = menuEntries({
        ...(values.menu as MenuData),
        meals: fieldState.value ?? {}
    } as MenuData);
    return {
        meals,
        addRef,
        error: (errors.menu as { mealList?: string } | undefined)?.mealList,
        full: meals.length >= 20,
        add: () => {
            if (Object.keys(api.getValue('menu.meals') ?? {}).length >= 20)
                return;
            fieldApi.setValue({
                ...(api.getValue('menu.meals') as MenuData['meals']),
                [`meal_${crypto.randomUUID().replaceAll('-', '')}`]: {
                    label: `Tiempo de comida ${meals.length + 1}`,
                    status: 'included',
                    time: '',
                    preparations: []
                }
            });
        }
    };
}
