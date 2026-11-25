import {
    useAutocomplete,
    type AutocompleteOption,
    type AutocompleteProps
} from './useAutocomplete';
import styles from './Autocomplete.module.css';

export default function Autocomplete<O extends AutocompleteOption>(
    props: AutocompleteProps<O>
) {
    const {
        render,
        inputRef,
        value,
        open,
        active,
        error,
        select,
        keyDown,
        highlight,
        change,
        focus,
        blur
    } = useAutocomplete(props);
    const message = error ?? props.searchError ?? props.message;
    return render(
        <div className={styles.root}>
            <label
                className={styles.label}
                htmlFor={props.id}
            >
                {props.label}
            </label>
            <div className={styles.control}>
                <input
                    ref={inputRef}
                    id={props.id}
                    name={props.name}
                    className={styles.input}
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={open ? `${props.id}-list` : undefined}
                    aria-activedescendant={
                        open && active >= 0
                            ? `${props.id}-option-${active}`
                            : undefined
                    }
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        message ? `${props.id}-message` : undefined
                    }
                    autoComplete="off"
                    disabled={props.disabled}
                    maxLength={props.maxLength}
                    value={value}
                    onChange={(event) => change(event.target.value)}
                    onFocus={focus}
                    onBlur={blur}
                    onKeyDown={keyDown}
                />
                {open && (
                    <div className={styles.popup}>
                        {props.loading && (
                            <p
                                className={styles.status}
                                role="status"
                            >
                                {props.loadingMessage ?? 'Buscando alimentos…'}
                            </p>
                        )}
                        <ul
                            className={styles.list}
                            role="listbox"
                            id={`${props.id}-list`}
                            aria-label={`Sugerencias de ${props.label}`}
                            aria-busy={props.loading}
                        >
                            {props.options.map((option, index) => (
                                <li
                                    role="option"
                                    id={`${props.id}-option-${index}`}
                                    key={option.value}
                                    className={styles.option}
                                    aria-selected={active === index}
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onMouseEnter={() => highlight(index)}
                                    onClick={() => select(option)}
                                >
                                    <span>{option.label}</span>
                                    {option.description && (
                                        <small>{option.description}</small>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {!props.loading && !props.options.length && (
                            <p className={styles.status}>
                                {props.searchError ??
                                    props.message ??
                                    'Escribe para buscar o captura una preparación libre.'}
                            </p>
                        )}
                    </div>
                )}
            </div>
            {message && (
                <p
                    className={styles.message}
                    id={`${props.id}-message`}
                    role={error || props.searchError ? 'alert' : 'status'}
                >
                    {message}
                </p>
            )}
        </div>
    );
}
