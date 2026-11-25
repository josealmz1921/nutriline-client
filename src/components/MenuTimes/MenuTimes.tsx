import { LuPlus } from 'react-icons/lu';
import MenuMeal from '../MenuMeal';
import { useMenuTimes } from './useMenuTimes';
import styles from './MenuTimes.module.css';

export default function MenuTimes() {
    const { meals, addRef, full, add, error } = useMenuTimes();
    return (
        <div className={styles.root}>
            {meals.map((meal) => (
                <MenuMeal
                    key={meal.id}
                    id={meal.id}
                    label={meal.label}
                />
            ))}
            <button
                ref={addRef}
                className={styles.add}
                type="button"
                disabled={full}
                onClick={add}
            >
                <LuPlus aria-hidden="true" /> Agregar tiempo de comida
            </button>
            {error && <p role="alert">{error}</p>}
        </div>
    );
}
