import Dialog from '../Dialog';
import ApiConsultationDetail from '../ApiConsultationDetail';
import styles from './ConsultationDialog.module.css';

export default function ConsultationDialog({
    id,
    onClose
}: {
    id: string;
    onClose: () => void;
}) {
    return (
        <Dialog
            isOpen
            wide
            stickyClose
            onClose={onClose}
            ariaLabel="Detalle de consulta guardada"
        >
            <div className={styles.content}>
                <ApiConsultationDetail
                    key={id}
                    id={id}
                />
            </div>
        </Dialog>
    );
}
