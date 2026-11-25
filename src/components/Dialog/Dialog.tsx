import { useDialog } from './useDialog';
import type { DialogProps } from './types';
import styles from './Dialog.module.css';
import { XMarkIcon } from '@heroicons/react/24/outline';
import Portal from '../Portal';

const Dialog = (props: DialogProps) => {
    const {
        children,
        isOpen,
        onClose,
        ariaLabel = 'Diálogo',
        wide = false,
        stickyClose = false,
        variant = 'modal',
        closeLabel = 'Cerrar formulario'
    } = props;
    const classes = styles;
    const { modalRef } = useDialog(props);

    if (!isOpen) return null;

    return (
        <Portal>
            <div
                className={
                    variant === 'drawer'
                        ? `${classes.root} ${classes.drawerRoot}`
                        : classes.root
                }
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={ariaLabel}
                    tabIndex={-1}
                    ref={modalRef}
                    className={
                        variant === 'drawer'
                            ? `${classes.content} ${classes.drawerContent}`
                            : wide
                              ? `${classes.content} ${classes.wide}`
                              : classes.content
                    }
                >
                    {stickyClose ? (
                        <div className={classes.closeBar}>
                            <button
                                type="button"
                                aria-label={closeLabel}
                                onClick={onClose}
                                className={classes.stickyCloseButton}
                            >
                                <XMarkIcon className={classes.icon} />
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            aria-label={closeLabel}
                            onClick={onClose}
                            className={classes.closeButton}
                        >
                            <XMarkIcon className={classes.icon} />
                        </button>
                    )}
                    {children}
                </div>
            </div>
        </Portal>
    );
};

export default Dialog;
