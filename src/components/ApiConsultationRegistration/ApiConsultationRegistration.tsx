import { useParams } from 'react-router-dom';
import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import ConsultationWizard from '../ConsultationWizard';
import { errorMessage } from '../../api/errors';
import { useApiConsultationRegistration } from './useApiConsultationRegistration';

export default function ApiConsultationRegistration() {
    const { patientId } = useParams();
    return <Capture key={patientId} />;
}
function Capture() {
    const { patient, save, message, busy, saveState } =
        useApiConsultationRegistration();
    if (patient.isPending)
        return (
            <QueryShimmer
                kind="record"
                label="Preparando consulta del paciente…"
            />
        );
    if (patient.isError)
        return (
            <ApiNotice
                error
                title="No pudimos preparar la consulta"
                message={errorMessage(patient.error)}
                onRetry={() => {
                    void patient.refetch();
                }}
            />
        );
    const p = patient.data;
    if (p.archivedAt)
        return (
            <ApiNotice
                title="Paciente archivado"
                message="Puedes consultar su historial, pero no registrar nuevas consultas."
            />
        );
    return (
        <ConsultationWizard
            key={p.id}
            patient={{
                id: p.id,
                name: p.fullName,
                birthDate: p.birthDate,
                email: p.email || 'Sin especificar',
                phone: p.phone || 'Sin especificar',
                occupation: p.occupation,
                status: 'active',
                updatedAt: p.updatedAt
            }}
            onSave={save}
            busy={busy}
            saveMessage={message}
            saveState={saveState}
        />
    );
}
