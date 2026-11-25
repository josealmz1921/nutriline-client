import { useRef, useState } from 'react';
import { useField } from 'informed';

const units = [
    { value: 'g', label: 'Gramo (g)' },
    { value: 'ml', label: 'Mililitro (ml)' },
    ...[
        'pieza',
        'taza',
        'cucharada',
        'cucharadita',
        'rebanada',
        'vaso',
        'tazón'
    ].map((value) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1)
    }))
];
export const unitOptions = [...units, { value: '__other__', label: 'Otra…' }];

export function useMenuUnit() {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const { fieldState, fieldApi, render } = useField({
        name: 'unit',
        inputRef: triggerRef
    });
    const [customValue, setCustomValue] = useState<string | null>(null);
    const draft = useRef('');
    const value = String(fieldState.value ?? '');
    const custom =
        (customValue !== null && customValue === value) ||
        Boolean(value && !units.some((unit) => unit.value === value));
    return {
        render,
        triggerRef,
        value,
        custom,
        selected: custom ? '__other__' : value,
        error:
            typeof fieldState.error === 'string' ? fieldState.error : undefined,
        select: (next: string) => {
            if (custom) draft.current = value;
            setCustomValue(next === '__other__' ? draft.current : null);
            fieldApi.setValue(next === '__other__' ? draft.current : next);
        },
        change: (next: string) => {
            setCustomValue(next);
            fieldApi.setValue(next);
        },
        blur: () => fieldApi.setTouched(true)
    };
}
