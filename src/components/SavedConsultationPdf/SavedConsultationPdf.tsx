import type { ApiConsultation } from '../../api/clinical';
import Dialog from '../Dialog';
import ReportPdfPreview from '../ReportPdfPreview';
import { useSavedConsultationPdf } from './useSavedConsultationPdf';
import styles from './SavedConsultationPdf.module.css';

export default function SavedConsultationPdf({
    consultation,
    updating = false
}: {
    consultation: ApiConsultation;
    updating?: boolean;
}) {
    const { model, error, open, close } = useSavedConsultationPdf(consultation);
    return (
        <section
            className={styles.root}
            aria-label="PDF de consulta guardada"
        >
            <button
                className={styles.button}
                type="button"
                disabled={updating}
                onClick={open}
            >
                Ver PDF de consulta guardada
            </button>
            <p>
                Copia de los datos persistidos, sin recalcular. No incluye menú
                ni cita y no equivale a aprobación clínica. El archivo PDF se
                genera localmente; no se almacena en el servidor.
            </p>
            {error && <p role="alert">{error}</p>}
            {model && (
                <Dialog
                    isOpen
                    wide
                    onClose={close}
                    ariaLabel="PDF de consulta guardada"
                >
                    <ReportPdfPreview
                        model={model}
                        onClose={close}
                    />
                </Dialog>
            )}
        </section>
    );
}
