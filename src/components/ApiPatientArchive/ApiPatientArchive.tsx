import type { ApiPatient } from '../../api/clinical';
import Dialog from '../Dialog';
import { useApiPatientArchive } from './useApiPatientArchive';
import styles from './ApiPatientArchive.module.css';

export default function ApiPatientArchive({
    patient
}: {
    patient: ApiPatient;
}) {
    const {
        open,
        mode,
        message,
        confirmed,
        pending,
        target,
        show,
        close,
        confirm,
        check
    } = useApiPatientArchive(patient);
    const reactivating = target?.action === 'reactivate';
    return (
        <section
            className={styles.root}
            aria-label="Archivo del paciente"
        >
            {confirmed && (
                <p
                    role="status"
                    className={styles.note}
                >
                    {confirmed === 'archive'
                        ? 'Paciente archivado en el servidor. Su historial y menús se conservan, con acceso a sus PDF. No se cancelaron citas.'
                        : 'Paciente reactivado en el servidor. Puedes editar su ficha y registrar nuevas consultas y menús. El historial y las citas no se modificaron.'}
                </p>
            )}
            {patient.archivedAt && (
                <p className={styles.note}>
                    Paciente archivado: puedes consultar su historial, menús y
                    PDF, pero no editar su ficha ni crear consultas o menús.
                </p>
            )}
            <button
                type="button"
                className={styles.archive}
                onClick={show}
            >
                {patient.archivedAt
                    ? 'Reactivar paciente'
                    : 'Archivar paciente'}
            </button>
            {open && (
                <Dialog
                    isOpen
                    onClose={close}
                    ariaLabel={
                        reactivating
                            ? 'Confirmar reactivación del paciente'
                            : 'Confirmar archivo del paciente'
                    }
                >
                    <div
                        className={styles.dialog}
                        aria-busy={pending}
                    >
                        <h2>
                            {reactivating
                                ? '¿Reactivar a este paciente?'
                                : '¿Archivar a este paciente?'}
                        </h2>
                        <p className={styles.identity}>
                            {target?.patient.fullName}
                            <span>{patient.id}</span>
                        </p>
                        {reactivating ? (
                            <>
                                <p>
                                    Volverá a aparecer entre los pacientes
                                    activos. Podrás editar su ficha y registrar
                                    nuevas consultas y menús.
                                </p>
                                <p>
                                    Se conservará intacto su historial y el
                                    acceso a sus PDF. No se crearán consultas ni
                                    se modificarán citas automáticamente. La
                                    versión de la ficha se comprobará antes de
                                    reactivar.
                                </p>
                            </>
                        ) : (
                            <>
                                <p>
                                    Dejará de aparecer entre los pacientes
                                    activos. Se conservarán su expediente,
                                    consultas y menús, con acceso a sus PDF; no
                                    se borrará información.
                                </p>
                                <p>
                                    No podrás editar su ficha ni registrar
                                    nuevas consultas o menús. Las citas
                                    existentes no se cancelarán automáticamente.
                                    Podrás reactivarlo desde este expediente con
                                    otra confirmación.
                                </p>
                            </>
                        )}
                        {message && (
                            <p
                                role="alert"
                                className={styles.error}
                            >
                                {message}
                            </p>
                        )}
                        {pending && (
                            <p role="status">
                                Comprobando el estado del paciente… No cierres
                                esta ventana.
                            </p>
                        )}
                        <div className={styles.actions}>
                            <button
                                type="button"
                                className={styles.confirm}
                                disabled={pending || mode === 'blocked'}
                                onClick={confirm}
                            >
                                {reactivating
                                    ? mode === 'uncertain'
                                        ? 'Repetir la misma reactivación'
                                        : 'Confirmar y reactivar paciente'
                                    : mode === 'uncertain'
                                      ? 'Repetir archivo del mismo paciente'
                                      : 'Confirmar y archivar paciente'}
                            </button>
                            {mode === 'uncertain' && (
                                <button
                                    type="button"
                                    className={styles.secondary}
                                    disabled={pending}
                                    onClick={check}
                                >
                                    Comprobar estado
                                </button>
                            )}
                            <button
                                type="button"
                                className={styles.secondary}
                                disabled={pending || mode === 'uncertain'}
                                onClick={close}
                            >
                                {mode === 'blocked' ? 'Cerrar' : 'Cancelar'}
                            </button>
                        </div>
                    </div>
                </Dialog>
            )}
        </section>
    );
}
