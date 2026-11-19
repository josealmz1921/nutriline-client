import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { patientQuery } from '../../api/clinical';
import { useSessionStore } from '../../auth/sessionStore';

export function useApiPatientEditing() {
    const { patientId = '' } = useParams();
    const account = useSessionStore((state) => state.user?.id || '');
    return useQuery(patientQuery(account, patientId));
}
