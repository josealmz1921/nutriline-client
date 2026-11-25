import { useEffect, useRef } from 'react';
import { useArrayFieldItemApi, useField } from 'informed';
import { confirmRemoval } from '../Dialog/confirmRemoval';

export function useMenuIngredient() {
    useField({ name: 'catalogId' });
    useField({ name: 'catalogVersion' });
    const { remove } = useArrayFieldItemApi();
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    return {
        removeIngredient: async () => {
            if (request.current) return;
            const controller = new AbortController();
            request.current = controller;
            try {
                if (
                    (await confirmRemoval(
                        '¿Eliminar este ingrediente?',
                        'Se quitará este ingrediente de la preparación.',
                        'Eliminar ingrediente',
                        controller.signal
                    )) &&
                    !controller.signal.aborted
                )
                    remove();
            } finally {
                if (request.current === controller) request.current = null;
            }
        }
    };
}
