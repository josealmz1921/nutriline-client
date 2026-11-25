import { useRef, useState, type KeyboardEvent } from 'react';
import { useField } from 'informed';

export interface AutocompleteOption {
    value: string;
    label: string;
    description?: string;
}
export interface AutocompleteProps<
    O extends AutocompleteOption = AutocompleteOption
> {
    name: string;
    id: string;
    label: string;
    options: readonly O[];
    loading?: boolean;
    loadingMessage?: string;
    validate?: (
        value: unknown,
        values: Record<string, unknown>
    ) => string | undefined;
    message?: string;
    searchError?: string;
    disabled?: boolean;
    maxLength?: number;
    onSearchChange: (text: string) => void;
    onSelect: (option: O) => void;
}

export function useAutocomplete<O extends AutocompleteOption>(
    props: AutocompleteProps<O>
) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { fieldApi, fieldState, render } = useField({
        name: props.name,
        validate: props.validate,
        inputRef
    });
    const [expanded, setExpanded] = useState(false);
    const [highlighted, setHighlighted] = useState(-1);
    const open = expanded && !props.disabled;
    const active = highlighted < props.options.length ? highlighted : -1;
    const value = String(fieldState.value ?? '');
    const select = (option: O) => {
        if (props.disabled || inputRef.current?.matches(':disabled')) return;
        fieldApi.setValue(option.label);
        fieldApi.setTouched(true);
        setExpanded(false);
        setHighlighted(-1);
        props.onSelect(option);
    };
    const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (props.disabled || event.nativeEvent.isComposing) return;
        if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            setExpanded(false);
            return;
        }
        if (event.key === 'Enter' && open) {
            event.preventDefault();
            if (active >= 0 && props.options[active])
                select(props.options[active]);
            else setExpanded(false);
            return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setExpanded(true);
            if (!props.options.length) return;
            const next =
                event.key === 'ArrowDown'
                    ? (active + 1) % props.options.length
                    : (active <= 0 ? props.options.length : active) - 1;
            setHighlighted(next);
            document
                .getElementById(`${props.id}-option-${next}`)
                ?.scrollIntoView?.({ block: 'nearest' });
        }
    };
    return {
        render,
        inputRef,
        value,
        open,
        active,
        error:
            typeof fieldState.error === 'string' ? fieldState.error : undefined,
        select,
        keyDown,
        highlight: setHighlighted,
        change: (text: string) => {
            fieldApi.setValue(text);
            setExpanded(true);
            setHighlighted(-1);
            props.onSearchChange(text);
        },
        focus: () => {
            setExpanded(true);
            props.onSearchChange(value);
        },
        blur: () => {
            fieldApi.setTouched(true);
            setExpanded(false);
        }
    };
}
