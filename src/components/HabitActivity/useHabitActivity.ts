import { useEffect, useRef } from 'react';
import { useArrayFieldItemApi } from 'informed';
import { confirmRemoval } from '../Dialog/confirmRemoval';

export function useHabitActivity(onDraftChange?: () => void) {
    const { remove } = useArrayFieldItemApi();
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    return {
        requestRemoval: async () => {
            if (request.current) return;
            const controller = new AbortController();
            request.current = controller;
            try {
                const confirmed = await confirmRemoval(
                    '¿Eliminar esta actividad?',
                    'Se eliminará esta actividad del borrador. Esta acción no se puede deshacer.',
                    'Eliminar actividad',
                    controller.signal
                );
                if (confirmed && !controller.signal.aborted) {
                    remove();
                    onDraftChange?.();
                }
            } finally {
                if (request.current === controller) request.current = null;
            }
        }
    };
}
