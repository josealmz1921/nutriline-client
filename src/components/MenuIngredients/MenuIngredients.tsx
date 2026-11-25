import { ArrayField } from 'informed';
import MenuFoodSearch from '../MenuFoodSearch';
import MenuIngredient from '../MenuIngredient';
import { useMenuIngredients } from './useMenuIngredients';
import styles from './MenuIngredients.module.css';

export default function MenuIngredients({
    id,
    searchable = true
}: {
    id: string;
    searchable?: boolean;
}) {
    const { full, addIngredient } = useMenuIngredients();
    return (
        <ArrayField name="ingredients">
            {({ addWithInitialValue, fields }) =>
                !searchable && fields.length === 0 ? (
                    <></>
                ) : (
                    <section
                        className={styles.root}
                        aria-label="Ingredientes de la preparación"
                    >
                        <h5>Ingredientes</h5>
                        {searchable && (
                            <MenuFoodSearch
                                id={id}
                                full={full}
                                onSelect={(ingredient) =>
                                    addIngredient(
                                        addWithInitialValue,
                                        ingredient
                                    )
                                }
                            />
                        )}
                        <ArrayField.Items>
                            {({ name, index }) => (
                                <MenuIngredient
                                    name={name}
                                    index={index}
                                />
                            )}
                        </ArrayField.Items>
                    </section>
                )
            }
        </ArrayField>
    );
}
