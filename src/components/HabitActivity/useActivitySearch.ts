import { useEffect, useState } from 'react';
import { useFieldApi } from 'informed';
import { useQuery } from '@tanstack/react-query';
import { activitiesQuery, type CatalogActivity } from '../../api/activities';
import { queryClient } from '../../api/queryClient';
import { errorMessage } from '../../api/errors';
import { useSessionStore } from '../../auth/sessionStore';

export function useActivitySearch(onDraftChange?: () => void) {
    const account = useSessionStore((state) => state.user?.id ?? '');
    const met = useFieldApi('met');
    const source = useFieldApi('source');
    const [search, setSearch] = useState('');
    const [term, setTerm] = useState('');
    useEffect(() => {
        const timeout = window.setTimeout(() => setTerm(search.trim()), 300);
        return () => window.clearTimeout(timeout);
    }, [search]);
    const query = useQuery(activitiesQuery(account, term), queryClient);
    const current =
        search.trim() === term && term.length >= 2 && term.length <= 100;
    return {
        options: current
            ? (query.data?.data ?? []).map((activity) => ({
                  value: activity.id,
                  label: activity.name,
                  description: `${activity.category} · ${activity.met} MET · ID ${activity.id}`,
                  activity
              }))
            : [],
        loading: Boolean(
            account &&
            search.trim().length >= 2 &&
            search.trim().length <= 100 &&
            (!current || query.isFetching)
        ),
        searchError:
            current && query.isError ? errorMessage(query.error) : undefined,
        message: !account
            ? 'Inicia sesión para buscar; puedes capturar una actividad libre.'
            : search.trim().length > 100
              ? 'Para buscar usa hasta 100 caracteres; puedes conservar el texto como actividad libre.'
              : current && query.isSuccess && !query.data?.data.length
                ? 'Sin resultados. Puedes conservar la actividad libre.'
                : 'Escribe al menos 2 caracteres para buscar. Catálogo histórico sin validación clínica; revisa el MET.',
        searchActivity: (text: string) => {
            setSearch(text);
            onDraftChange?.();
        },
        selectActivity: ({ activity }: { activity: CatalogActivity }) => {
            met.setValue(activity.met);
            source.setValue(
                `Catálogo histórico deportsmets · ${activity.id} · ${query.data?.meta.catalogVersion ?? 'legacy-activities-822-v1'} · sin validación clínica`
            );
            setSearch('');
            onDraftChange?.();
        }
    };
}
