import { useSwitch, type SwitchProps } from './useSwitch';
import styles from './Switch.module.css';

export default function Switch(props: SwitchProps) {
    const { render, inputRef, checked, change, blur } = useSwitch(props);
    return render(
        <label
            className={styles.root}
            htmlFor={props.id}
        >
            <input
                ref={inputRef}
                className={styles.input}
                id={props.id}
                name={props.name}
                type="checkbox"
                role="switch"
                checked={checked}
                disabled={props.disabled}
                aria-controls={props.controls}
                onChange={(event) => change(event.target.checked)}
                onBlur={blur}
            />
            <span
                className={styles.track}
                aria-hidden="true"
            >
                <span className={styles.thumb} />
            </span>
            <span>{props.label}</span>
        </label>
    );
}
