import { ArrayField, type ArrayFieldApi } from 'informed';
import type { RefObject } from 'react';
import { LuPlus } from 'react-icons/lu';
import Input from '../Input';
import Select from '../Select';
import MenuPreparation from '../MenuPreparation';
import type { MenuMealId } from '../DailyMenu/menuModel';
import { useMenuMeal } from './useMenuMeal';
import styles from './MenuMeal.module.css';

const options = [
    { value: '', label: 'Selecciona una opción' },
    { value: 'included', label: 'Incluir en el menú' },
    { value: 'notIncluded', label: 'No incluido en este menú' }
];
export default function MenuMeal({
    id,
    label,
    arrayFieldApiRef
}: {
    id: MenuMealId;
    label: string;
    arrayFieldApiRef?: RefObject<ArrayFieldApi | null>;
}) {
    const { included, addPreparation } = useMenuMeal(id);
    const name = `menu.meals.${id}`;
    return (
        <section
            className={styles.root}
            aria-label={`Menú · ${label}`}
        >
            <h4>{label}</h4>
            <Select
                name={`${name}.status`}
                label={`Incluir en menú · ${label}`}
                options={options}
            />
            <div hidden={!included}>
                <Input
                    identifier={`${name}.time`}
                    label={`Horario del menú · ${label} (opcional)`}
                    type="time"
                />
                <ArrayField
                    name={`${name}.preparations`}
                    arrayFieldApiRef={arrayFieldApiRef}
                >
                    {({ addWithInitialValue }) => (
                        <>
                            <ArrayField.Items>
                                {({ name, index }) => (
                                    <MenuPreparation
                                        name={name}
                                        context={`${label} · Preparación ${index + 1}`}
                                    />
                                )}
                            </ArrayField.Items>
                            <button
                                type="button"
                                className={styles.add}
                                onClick={() =>
                                    addPreparation(addWithInitialValue)
                                }
                            >
                                <LuPlus aria-hidden="true" /> Agregar al menú ·{' '}
                                {label}
                            </button>
                        </>
                    )}
                </ArrayField>
            </div>
            {!included && (
                <p className={styles.note}>
                    Los borradores de este tiempo se conservan, pero no se
                    incluyen en el PDF si seleccionas «No incluido».
                </p>
            )}
        </section>
    );
}
