import { useFieldState, type ArrayFieldApi } from 'informed';
import type { MenuIngredient } from '../DailyMenu/menuModel';

export function useMenuIngredients() {
    const { value } = useFieldState('ingredients');
    const full = Array.isArray(value) && value.length >= 50;
    return {
        full,
        addIngredient: (
            add: ArrayFieldApi['addWithInitialValue'],
            ingredient: MenuIngredient
        ) => {
            if (!full) add(ingredient);
        }
    };
}
