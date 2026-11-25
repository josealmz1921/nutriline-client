import { useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { foodsQuery, type CatalogFood } from '../../api/foods';
import { queryClient } from '../../api/queryClient';
import { useSessionStore } from '../../auth/sessionStore';
import type { MenuIngredient } from '../DailyMenu/menuModel';

export function useMenuFoodSearch(
    onSelect: (ingredient: MenuIngredient) => void
) {
    const account = useSessionStore((state) => state.user?.id ?? '');
    const [search, setSearch] = useState('');
    const [term, setTerm] = useState('');
    const [page, setPage] = useState(1);
    const [notice, setNotice] = useState('');
    const query = useQuery(foodsQuery(account, term, page), queryClient);
    const submit = () => {
        setTerm(search.trim());
        setPage(1);
        setNotice('');
    };
    return {
        search,
        setSearch,
        query,
        page,
        notice,
        authenticated: Boolean(account),
        submit,
        searchKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                submit();
            }
        },
        previous: () => setPage((current) => Math.max(1, current - 1)),
        next: () => setPage((current) => current + 1),
        select: (food: CatalogFood) => {
            if (!query.data) return;
            onSelect({
                catalogId: food.id,
                catalogVersion: query.data.meta.catalogVersion,
                name: food.name,
                quantity: food.usableReference ? food.quantity : '',
                unit: food.usableReference ? food.unit : ''
            });
            setNotice(
                food.usableReference
                    ? `${food.name} agregado. Revisa la cantidad y unidad de referencia.`
                    : `${food.name} agregado sin cantidad ni unidad: la referencia histórica es incompleta; complétalas manualmente.`
            );
        }
    };
}
