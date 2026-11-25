import Input from '../Input';
import MenuUnit from '../MenuUnit';
import { useMenuIngredient } from './useMenuIngredient';
import styles from './MenuIngredient.module.css';

export default function MenuIngredient({
    name,
    index
}: {
    name: string;
    index: number;
}) {
    const { removeIngredient } = useMenuIngredient();
    return (
        <fieldset className={styles.root}>
            <legend>Ingrediente {index + 1}</legend>
            <div className={styles.fields}>
                <Input
                    identifier="name"
                    id={`${name}.name`}
                    label="Alimento del ingrediente"
                    disabled
                />
                <Input
                    identifier="quantity"
                    id={`${name}.quantity`}
                    label="Cantidad del ingrediente"
                    inputMode="decimal"
                    maxLength={12}
                />
                <MenuUnit id={`${name}.unit`} />
            </div>
            <button
                type="button"
                className={styles.remove}
                onClick={removeIngredient}
            >
                Quitar ingrediente {index + 1}
            </button>
        </fieldset>
    );
}
