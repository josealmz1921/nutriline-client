import { useEffect, useRef, useState } from 'react';
import { useArrayFieldItemApi, useFieldApi, useFieldState } from 'informed';
import { confirmRemoval } from '../Dialog/confirmRemoval';
import { useQuery } from '@tanstack/react-query';
import { foodsQuery, type CatalogFood } from '../../api/foods';
import { queryClient } from '../../api/queryClient';
import { useSessionStore } from '../../auth/sessionStore';
import { errorMessage } from '../../api/errors';
import { hasMenuErrors } from '../DailyMenu/menuDisclosure';

function useOptionalText(field: string) {
    const { value } = useFieldState(field);
    const api = useFieldApi(field);
    const { value: enabled } = useFieldState(`${field}Enabled`);
    const draft = useRef('');
    const checked = enabled === undefined ? Boolean(value) : Boolean(enabled);
    return {
        checked,
        initialValue: Boolean(value),
        change: (next: boolean) => {
            if (!next) {
                draft.current = String(value ?? '');
                api.setValue('');
            } else {
                api.setValue(draft.current);
            }
        }
    };
}

export function useMenuPreparation(name: string) {
    const { remove } = useArrayFieldItemApi();
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    const instructions = useOptionalText('instructions');
    const substitutions = useOptionalText('substitutions');
    const quantityApi = useFieldApi('quantity');
    const unitApi = useFieldApi('unit');
    const row = useFieldState(name, false);
    const foodName = useFieldState('name');
    const quantity = useFieldState('quantity');
    const unit = useFieldState('unit');
    const [expanded, setExpanded] = useState(!foodName.value);
    const summary = [
        String(foodName.value || 'Nuevo alimento o preparación'),
        [quantity.value, unit.value].filter(Boolean).join(' ')
    ]
        .filter(Boolean)
        .join(' · ');
    const account = useSessionStore((state) => state.user?.id ?? '');
    const [search, setSearch] = useState('');
    const [term, setTerm] = useState('');
    const [notice, setNotice] = useState('');
    useEffect(() => {
        const timeout = window.setTimeout(() => setTerm(search.trim()), 300);
        return () => window.clearTimeout(timeout);
    }, [search]);
    const query = useQuery(foodsQuery(account, term, 1), queryClient);
    const current = search.trim() === term && search.trim().length >= 2;
    const options =
        current && query.data
            ? query.data.data.map((food) => ({
                  value: food.id,
                  label: food.name,
                  description: food.usableReference
                      ? `${food.fraction || food.quantity} ${food.unit} · ${food.group}`
                      : 'Referencia incompleta: captura cantidad y unidad manualmente.',
                  food
              }))
            : [];
    return {
        summary,
        open: expanded || hasMenuErrors(row.error),
        setExpanded,
        options,
        loading: Boolean(
            account &&
            search.trim().length >= 2 &&
            (!current || query.isFetching)
        ),
        searchError:
            current && query.isError ? errorMessage(query.error) : undefined,
        message:
            notice ||
            (!account
                ? 'Inicia sesión para consultar el catálogo; puedes escribir una preparación libre.'
                : search.trim().length < 2
                  ? 'Escribe al menos 2 caracteres para buscar o captura una preparación libre.'
                  : current && query.isSuccess && !options.length
                    ? 'Sin resultados. Puedes conservar el nombre como preparación libre.'
                    : 'Referencia histórica sin validación clínica. Cantidad y unidad son editables.'),
        searchFood: (text: string) => {
            setSearch(text);
            setNotice('');
        },
        selectFood: ({ food }: { food: CatalogFood }) => {
            quantityApi.setValue(food.usableReference ? food.quantity : '');
            unitApi.setValue(food.usableReference ? food.unit : '');
            setSearch('');
            setNotice(
                food.usableReference
                    ? 'Cantidad y unidad de referencia completadas. Puedes editarlas.'
                    : 'Referencia incompleta: completa cantidad y unidad manualmente.'
            );
        },
        instructions,
        substitutions,
        requestRemoval: async () => {
            if (request.current) return;
            const controller = new AbortController();
            request.current = controller;
            try {
                const confirmed = await confirmRemoval(
                    '¿Eliminar esta preparación?',
                    'Se eliminará esta preparación del borrador junto con su contenido. Esta acción no se puede deshacer.',
                    'Eliminar preparación',
                    controller.signal
                );
                if (confirmed && !controller.signal.aborted) remove();
            } finally {
                if (request.current === controller) request.current = null;
            }
        }
    };
}
