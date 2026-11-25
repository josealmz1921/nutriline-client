import { useRef, useState, type SyntheticEvent } from 'react';
import type { FormApi, FormState } from 'informed';
import { buildMenuReport, emptyMenu, reviewMenu } from './menuModel';
import type { ReportModel } from '../PdfReportDocument/reportModel';
import { fillMenuExample } from './fillMenuExample';

export function useDailyMenu(patient: { name?: string; birthDate: string }) {
    const formApiRef = useRef<FormApi | null>(null);
    const [initialValues] = useState(() => ({ menu: emptyMenu() }));
    const [preview, setPreview] = useState<ReportModel | null>(null);
    const [error, setError] = useState('');
    const [open, setOpen] = useState(false);
    const handleToggle = (event: SyntheticEvent<HTMLDetailsElement>) =>
        setOpen(event.currentTarget.open);
    const handleSubmit = ({ values }: FormState) => {
        try {
            setPreview(buildMenuReport(reviewMenu(values.menu), patient));
            setError('');
        } catch {
            setError(
                'Revisa los datos del menú y del paciente antes de exportar. No se ha guardado información.'
            );
        }
    };
    const fillDevRows = () => {
        return fillMenuExample(formApiRef.current);
    };
    return {
        formApiRef,
        initialValues,
        fillDevRows,
        open,
        handleToggle,
        preview,
        error,
        handleSubmit,
        closePreview: () => setPreview(null)
    };
}
