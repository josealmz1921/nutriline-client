import { useFieldState, type ArrayFieldApi } from 'informed';
import { emptyMenuPreparation, type MenuMealId } from '../DailyMenu/menuModel';

export function useMenuMeal(id: MenuMealId) {
    const { value } = useFieldState(`menu.meals.${id}.status`);
    return {
        included: value === 'included',
        addPreparation: (add: ArrayFieldApi['addWithInitialValue']) =>
            add(emptyMenuPreparation())
    };
}
