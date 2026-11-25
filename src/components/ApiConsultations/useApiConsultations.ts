import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { FormApi, FormState } from 'informed';
import { useNavigate } from 'react-router-dom';
import {
    consultationsQuery,
    type ConsultationDirectoryFilters
} from '../../api/consultations';
import { patientsQuery } from '../../api/clinical';
import { useSessionStore } from '../../auth/sessionStore';

export const initialFilters: ConsultationDirectoryFilters = {
    search: '',
    status: 'all',
    order: 'recent',
    fromDate: '',
    toDate: ''
};
export function useApiConsultations() {
    const account = useSessionStore((state) => state.user?.id || '');
    const navigate = useNavigate();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const formApi = useRef<FormApi | null>(null);
    const [filters, setFilters] = useState(initialFilters);
    const [debounced, setDebounced] = useState('');
    const [page, setPage] = useState(1);
    const [selectedConsultation, setSelectedConsultation] = useState<
        string | null
    >(null);
    const closeConsultation = useCallback(
        () => setSelectedConsultation(null),
        []
    );
    const [choosingPatient, setChoosingPatient] = useState(false);
    const [patientSearch, setPatientSearch] = useState('');
    const [patientDebounced, setPatientDebounced] = useState('');
    const [patientPage, setPatientPage] = useState(1);
    useEffect(() => {
        document.title = 'Consultas · nutri.io';
        headingRef.current?.focus();
    }, []);
    useEffect(() => {
        const timer = setTimeout(
            () => setDebounced(filters.search.trim()),
            300
        );
        return () => clearTimeout(timer);
    }, [filters.search]);
    useEffect(() => {
        const timer = setTimeout(
            () => setPatientDebounced(patientSearch.trim()),
            300
        );
        return () => clearTimeout(timer);
    }, [patientSearch]);
    const invalidRange = Boolean(
        filters.fromDate && filters.toDate && filters.fromDate > filters.toDate
    );
    const searching = filters.search.trim() !== debounced;
    const query = useQuery({
        ...consultationsQuery(account, page, { ...filters, search: debounced }),
        enabled: Boolean(account) && !invalidRange && !searching
    });
    const patientsSearching = patientSearch.trim() !== patientDebounced;
    const patients = useQuery({
        ...patientsQuery(account, patientPage, patientDebounced, false),
        enabled: Boolean(account) && choosingPatient && !patientsSearching
    });
    const total = query.data?.meta.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / 5));
    const entries =
        query.data?.data.map((row) => ({
            patient: {
                id: row.patientId,
                name: row.patient.fullName,
                status: row.patient.archivedAt
                    ? ('archived' as const)
                    : ('active' as const)
            },
            consultation: {
                id: row.id,
                occurredAt: row.occurredAt,
                reason: row.reason
            }
        })) ?? [];
    const handleFormChange = ({ values }: FormState) => {
        setFilters({
            search: String(values.search ?? '').slice(0, 150),
            status:
                values.status === 'active' || values.status === 'archived'
                    ? values.status
                    : 'all',
            order:
                values.order === 'oldest' || values.order === 'patient'
                    ? values.order
                    : 'recent',
            fromDate: String(values.fromDate ?? ''),
            toDate: String(values.toDate ?? '')
        });
        setPage(1);
    };
    const closePatientChoice = useCallback(() => setChoosingPatient(false), []);
    return {
        selectedConsultation,
        selectConsultation: setSelectedConsultation,
        closeConsultation,
        headingRef,
        formApi,
        filters,
        page,
        pageCount,
        setPage,
        query,
        entries,
        total,
        invalidRange,
        searching,
        first: entries.length ? (page - 1) * 5 + 1 : 0,
        last: entries.length ? (page - 1) * 5 + entries.length : 0,
        handleFormChange,
        resetFilters: () => {
            formApi.current?.reset();
            setPage(1);
        },
        choosingPatient,
        closePatientChoice,
        showPatientChoice: () => {
            setPatientSearch('');
            setPatientDebounced('');
            setPatientPage(1);
            setChoosingPatient(true);
        },
        patients,
        patientsSearching,
        patientPage,
        setPatientPage,
        patientPageCount: Math.max(
            1,
            Math.ceil((patients.data?.meta.total ?? 0) / 5)
        ),
        patientSearchChanged: ({ values }: FormState) => {
            setPatientSearch(String(values.patientSearch ?? '').slice(0, 150));
            setPatientPage(1);
        },
        selectPatient: (id: string) => {
            if (
                patients.data?.data.some(
                    (patient) => patient.id === id && !patient.archivedAt
                )
            )
                navigate(
                    `/dashboard/pacientes/${encodeURIComponent(id)}/consultas/nueva`
                );
        }
    };
}
