import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useParams } from 'react-router-dom';
import { useSessionStore } from '../../auth/sessionStore';
import { historyQuery, patientQuery } from '../../api/clinical';

export function useApiPatientRecord() {
    const { patientId = '' } = useParams();
    const user = useSessionStore((state) => state.user);
    const location = useLocation();
    const [historyPage, setHistoryPage] = useState(1);
    const [selected, setSelected] = useState<string | null>(null);
    const patient = useQuery(patientQuery(user?.id || '', patientId));
    const history = useQuery({
        ...historyQuery(user?.id || '', patientId, historyPage),
        enabled: patient.isSuccess
    });
    useEffect(() => {
        document.title = `${patient.data ? `Expediente de ${patient.data.fullName}` : 'Expediente'} · nutri.io`;
    }, [patient.data]);
    return {
        patient,
        history,
        historyPage,
        selected,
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
