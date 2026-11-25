import { ArrayField, type ArrayFieldApi } from 'informed';
import type { RefObject } from 'react';
import { LuPlus } from 'react-icons/lu';
import Input from '../Input';
import { LuTrash2 } from 'react-icons/lu';
import MenuPreparation from '../MenuPreparation';
import Collapsible from '../Collapsible';
import { useMenuMeal } from './useMenuMeal';
import styles from './MenuMeal.module.css';

export default function MenuMeal({
    id,
    label,
    arrayFieldApiRef
}: {
    id: string;
    label: string;
    arrayFieldApiRef?: RefObject<ArrayFieldApi | null>;
}) {
    const {
        included,
        addPreparation,
        toggleIncluded,
        triggerRef,
        error,
        count,
        open,
        setExpanded
    } = useMenuMeal(id);
    const name = `menu.meals.${id}`;
    return (
        <section
            className={styles.root}
            aria-label={`Menú · ${label}`}
        >
            <Collapsible
                title={`${label || 'Nuevo tiempo de comida'} · ${count} ${count === 1 ? 'alimento o preparación' : 'alimentos o preparaciones'}${included ? '' : ' · No incluido'}`}
                isOpen={open}
                onToggle={setExpanded}
                classes={{
                    container: styles.disclosure,
                    panel: styles.panel,
                    button: styles.heading,
                    buttonCollapse: styles.heading
                }}
            >
                <button
                    ref={triggerRef}
                    type="button"
                    className={styles.toggle}
                    aria-expanded={included}
                    aria-controls={`${name}-content`}
                    aria-describedby={error ? `${name}-error` : undefined}
                    onClick={toggleIncluded}
                >
                    {included ? (
                        <LuTrash2 aria-hidden="true" />
                    ) : (
                        <LuPlus aria-hidden="true" />
                    )}
                    {included
                        ? `Quitar ${label.toLowerCase() || 'tiempo de comida'} del menú`
                        : `Agregar ${label.toLowerCase() || 'tiempo de comida'} al menú`}
                </button>
                {error && (
                    <p
                        id={`${name}-error`}
                        role="alert"
                    >
                        {error}
                    </p>
                )}
                <div
                    id={`${name}-content`}
                    hidden={!included}
                >
                    <Input
                        identifier={`${name}.label`}
                        label="Nombre del tiempo de comida"
                        maxLength={100}
                    />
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
                                    <LuPlus aria-hidden="true" /> Agregar
                                    alimento o preparación · {label}
                                </button>
                            </>
                        )}
                    </ArrayField>
                </div>
                {!included && (
                    <p className={styles.note}>
                        Los borradores de este tiempo se conservan, pero no se
                        presentan como indicaciones en el PDF mientras no lo
                        agregues de nuevo.
                    </p>
                )}
            </Collapsible>
        </section>
    );
}
