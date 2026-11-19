import { useState } from 'react';
import type { ApiConsultation } from '../../api/clinical';
import type { ReportModel } from '../PdfReportDocument/reportModel';
import { buildSavedConsultationReport } from './savedConsultationReport';

export function useSavedConsultationPdf(consultation: ApiConsultation) {
    const [model, setModel] = useState<ReportModel | null>(null);
    const [error, setError] = useState('');
    const open = () => {
        setError('');
        try {
            setModel(buildSavedConsultationReport(consultation));
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : 'No se pudo preparar el PDF de esta consulta. No se modificó el registro.'
            );
        }
    };
    return { model, error, open, close: () => setModel(null) };
}
