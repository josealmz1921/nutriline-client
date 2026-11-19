import QueryShimmer from '../QueryShimmer';
import ApiNotice from '../ApiNotice';
import ApiPatientForm from '../ApiPatientForm';
import { errorMessage } from '../../api/errors';
import { useApiPatientEditing } from './useApiPatientEditing';

export default function ApiPatientEditing() {
    const query = useApiPatientEditing();
    if (query.isPending)
        return (
            <QueryShimmer
                kind="record"
                label="Preparando edición del paciente…"
            />
        );
    if (query.isError)
        return (
            <ApiNotice
                error
                title="No pudimos abrir la edición"
                message={errorMessage(query.error)}
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    if (query.data.archivedAt)
        return (
            <ApiNotice
                title="Paciente archivado"
                message="El expediente sigue disponible, pero un paciente archivado no se puede editar. No se modificaron datos."
            />
        );
    return (
        <ApiPatientForm
            key={query.data.id}
            patient={query.data}
        />
    );
}
