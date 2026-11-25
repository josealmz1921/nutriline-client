import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type KeyboardEvent
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useParams } from 'react-router-dom';
import { useSessionStore } from '../../auth/sessionStore';
import { historyQuery, patientQuery } from '../../api/clinical';
import { menusQuery } from '../../api/menus';
import type { ApiMenusActions } from '../ApiMenus/useApiMenus';

export const recordTabs = [
    { id: 'summary', label: 'Resumen' },
    { id: 'consultations', label: 'Consultas' },
    { id: 'menus', label: 'Menús' },
    { id: 'personal', label: 'Datos del paciente' }
] as const;
type RecordTab = (typeof recordTabs)[number]['id'];

export function useApiPatientRecord() {
    const { patientId = '' } = useParams();
    const user = useSessionStore((state) => state.user);
    const location = useLocation();
    const [historyPage, setHistoryPage] = useState(1);
    const [tab, setTab] = useState<RecordTab>('summary');
    const menuActions = useRef<ApiMenusActions>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const closeConsultation = useCallback(() => setSelected(null), []);
    const patient = useQuery(patientQuery(user?.id || '', patientId));
    const history = useQuery({
        ...historyQuery(user?.id || '', patientId, historyPage),
        enabled: patient.isSuccess
    });
    const latestHistory = useQuery({
        ...historyQuery(user?.id || '', patientId, 1),
        enabled: patient.isSuccess
    });
    const menus = useQuery({
        ...menusQuery(user?.id || '', patientId, 1),
        enabled: patient.isSuccess
    });
    const tabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const index = recordTabs.findIndex((item) => item.id === tab);
        const next =
            event.key === 'ArrowRight'
                ? (index + 1) % recordTabs.length
                : event.key === 'ArrowLeft'
                  ? (index + recordTabs.length - 1) % recordTabs.length
                  : event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? recordTabs.length - 1
                      : -1;
        if (next < 0) return;
        event.preventDefault();
        setTab(recordTabs[next].id);
        document.getElementById(`record-tab-${recordTabs[next].id}`)?.focus();
    };
    useEffect(() => {
        document.title = `${patient.data ? `Expediente de ${patient.data.fullName}` : 'Expediente'} · nutri.io`;
    }, [patient.data]);
    return {
        patient,
        tab,
        setTab,
        changeSection: (event: ChangeEvent<HTMLSelectElement>) => {
            const next = recordTabs.find(
                (item) => item.id === event.target.value
            );
            if (next) setTab(next.id);
        },
        tabKeyDown,
        menuActions,
        menus,
        latestHistory,
        createMenu: () => {
            if (patient.data?.archivedAt || !patient.isSuccess) return;
            setTab('menus');
            menuActions.current?.create();
        },
        history,
        historyPage,
        selected,
        closeConsultation,
        saved:
            location.state?.patientSaved === 'created' ||
            location.state?.patientSaved === 'updated',
        selectConsultation: setSelected,
        timeZone:
            user?.nutritionistProfile?.timezone ||
            Intl.DateTimeFormat().resolvedOptions().timeZone,
        changePage: (page: number) => {
            setHistoryPage(page);
            setSelected(null);
        }
    };
}
