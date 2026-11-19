import Swal from 'sweetalert2';
import styles from './Dialog.module.css';

export async function confirmDiscard(
    title: string,
    text: string,
    signal: AbortSignal
): Promise<boolean> {
    if (signal.aborted || Swal.isVisible()) return false;
    const cancel = () => Swal.close();
    signal.addEventListener('abort', cancel, { once: true });
    try {
        const result = await Swal.fire({
            title,
            text,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Salir sin guardar',
            cancelButtonText: 'Seguir editando',
            focusCancel: true,
            reverseButtons: true,
            returnFocus: true,
            allowOutsideClick: false,
            keydownListenerCapture: true,
            buttonsStyling: false,
            customClass: {
                container: styles.alertContainer,
                popup: styles.alertPopup,
                title: styles.alertTitle,
                htmlContainer: styles.alertText,
                actions: styles.alertActions,
                confirmButton: styles.alertConfirm,
                cancelButton: styles.alertCancel
            }
        });
        return !signal.aborted && result.isConfirmed;
    } finally {
        signal.removeEventListener('abort', cancel);
    }
}
