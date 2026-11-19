import { LuTrash2 } from 'react-icons/lu';
import Input from '../Input';
import { useMenuPreparation } from './useMenuPreparation';
import styles from './MenuPreparation.module.css';

export default function MenuPreparation({
    name,
    context
}: {
    name: string;
    context: string;
}) {
    const { confirming, remove, requestRemoval, cancelRemoval } =
        useMenuPreparation();
    return (
        <fieldset className={styles.root}>
            <legend>{context}</legend>
            <div className={styles.fields}>
                <Input
                    identifier="name"
                    id={`${name}.name`}
                    label={`Preparación o alimento del menú · ${context}`}
                    maxLength={150}
                />
                <Input
                    identifier="quantity"
                    id={`${name}.quantity`}
                    label={`Cantidad del menú · ${context}`}
                    inputMode="decimal"
                    maxLength={12}
                />
                <Input
                    identifier="unit"
                    id={`${name}.unit`}
                    label={`Unidad del menú · ${context}`}
                    maxLength={40}
                    placeholder="Ej. taza, pieza, g"
                />
            </div>
            <Input
                identifier="instructions"
                id={`${name}.instructions`}
                label={`Preparación e indicaciones · ${context} (opcional)`}
                maxLength={1000}
            />
            <Input
                identifier="substitutions"
                id={`${name}.substitutions`}
                label={`Sustituciones indicadas · ${context} (opcional)`}
                placeholder="Escribe alternativa, cantidad y unidad solo si la autorizas."
                maxLength={1000}
            />
            {confirming ? (
                <div
                    role="group"
                    aria-label={`Confirmar eliminación del menú · ${context}`}
                >
                    <p>Se quitará esta preparación del borrador. ¿Continuar?</p>
                    <button
                        type="button"
                        onClick={cancelRemoval}
                    >
                        Conservar preparación del menú
                    </button>
                    <button
                        type="button"
                        onClick={remove}
                    >
                        Confirmar eliminación del menú
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={requestRemoval}
                >
                    <LuTrash2 aria-hidden="true" /> Quitar del menú · {context}
                </button>
            )}
        </fieldset>
    );
}
