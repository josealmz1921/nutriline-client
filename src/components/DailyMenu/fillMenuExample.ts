import type { FormApi } from 'informed';
import { menuMeals } from './menuModel';

// Solo desarrollo: nunca sustituye tiempos capturados ni borradores quitados.
export function fillMenuExample(api: FormApi | null) {
    if (
        !import.meta.env.DEV ||
        !api ||
        Object.keys(api.getValue('menu.meals') ?? {}).length
    )
        return 0;
    api.setValue(
        'menu.meals',
        Object.fromEntries(
            menuMeals.map(({ id, label }) => [
                id,
                {
                    label,
                    status: 'included',
                    time: '',
                    preparations: [
                        {
                            name: `Preparación ficticia del menú · ${label}`,
                            quantity: '1',
                            unit: 'porción de ejemplo',
                            instructions:
                                'Ejemplo de interfaz, no indicación clínica.',
                            substitutions: ''
                        }
                    ]
                }
            ])
        )
    );
    return menuMeals.length;
}
