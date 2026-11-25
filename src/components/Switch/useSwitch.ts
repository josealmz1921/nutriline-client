import { useRef } from 'react';
import { useField } from 'informed';

export interface SwitchProps {
    name: string;
    id: string;
    label: string;
    initialValue?: boolean;
    disabled?: boolean;
    controls?: string;
    onValueChange?: (enabled: boolean) => void;
}

export function useSwitch({
    name,
    initialValue,
    disabled,
    onValueChange
}: SwitchProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { fieldApi, fieldState, render } = useField({
        name,
        type: 'checkbox',
        initialValue,
        inputRef
    });
    return {
        render,
        inputRef,
        checked: Boolean(fieldState.value),
        change: (enabled: boolean) => {
            if (disabled) return;
            fieldApi.setValue(enabled);
            onValueChange?.(enabled);
        },
        blur: () => fieldApi.setTouched(true)
    };
}
