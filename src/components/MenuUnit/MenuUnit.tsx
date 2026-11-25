import SelectControl from '../Select/components/SelectControl';
import { unitOptions, useMenuUnit } from './useMenuUnit';
import styles from './MenuUnit.module.css';

export default function MenuUnit({ id }: { id: string }) {
    const state = useMenuUnit();
    return state.render(
        <div className={styles.root}>
            <SelectControl
                id={id}
                label="Unidad"
                options={unitOptions}
                value={state.selected}
                controlled
                controlRef={state.triggerRef}
                onValueChange={state.select}
                onBlur={state.blur}
                error={state.error}
                touched={Boolean(state.error)}
                message={state.error}
            />
            {state.custom && (
                <div className={styles.custom}>
                    <label htmlFor={`${id}-custom`}>Especifica la unidad</label>
                    <input
                        id={`${id}-custom`}
                        className={styles.input}
                        value={state.value}
                        onChange={(event) => state.change(event.target.value)}
                        onBlur={state.blur}
                        maxLength={40}
                        aria-invalid={Boolean(state.error)}
                        aria-describedby={
                            state.error ? `${id}-message` : undefined
                        }
                    />
                </div>
            )}
        </div>
    );
}
