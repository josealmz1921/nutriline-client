import { useQuery } from '@tanstack/react-query';
import { useSessionStore } from '../../auth/sessionStore';
import { consultationQuery } from '../../api/clinical';
import { useLocation } from 'react-router-dom';

export function useApiConsultationDetail(id: string) {
    const user = useSessionStore((state) => state.user);
    const location = useLocation();
    const query = useQuery(consultationQuery(user?.id || '', id));
    return {
        query,
        saved: location.state?.consultationSaved === true,
        timeZone:
            user?.nutritionistProfile?.timezone ||
            Intl.DateTimeFormat().resolvedOptions().timeZone
    };
}
