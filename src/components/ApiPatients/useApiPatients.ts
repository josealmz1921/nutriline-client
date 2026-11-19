import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { FormState } from 'informed';
import { useSessionStore } from '../../auth/sessionStore';
import { patientsQuery, patientPreview } from '../../api/clinical';

export function useApiPatients() {
    const account = useSessionStore((state) => state.user?.id || '');
    const [search, setSearch] = useState('');
    const [debounced, setDebounced] = useState('');
    const [archived, setArchived] = useState(false);
    const [page, setPage] = useState(1);
    useEffect(() => {
        document.title = 'Pacientes · nutri.io';
    }, []);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(search.trim()), 300);
        return () => clearTimeout(timer);
    }, [search]);
    const query = useQuery(patientsQuery(account, page, debounced, archived));
    const patients =
        query.data?.data.map((patient) => patientPreview(patient)) || [];
    const total = query.data?.meta.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / 5));
    return {
        query,
        patients,
        total,
        page,
        pageCount,
        archived,
        searching: search.trim() !== debounced,
        first: patients.length ? (page - 1) * 5 + 1 : 0,
        last: (page - 1) * 5 + patients.length,
        setPage,
        selectStatus: (value: boolean) => {
            setArchived(value);
            setPage(1);
        },
        searchChanged: ({ values }: FormState) => {
            setSearch(
                typeof values.search === 'string'
                    ? values.search.slice(0, 150)
                    : ''
            );
            setPage(1);
        },
        refresh: () => {
            void query.refetch();
        }
    };
}
