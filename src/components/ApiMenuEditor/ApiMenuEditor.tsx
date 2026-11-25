import { Form } from 'informed';
import type { ApiPatient } from '../../api/clinical';
import type { SavedMenu } from '../../api/menus';
import Input from '../Input';
import Textarea from '../Textarea';
import MenuTimes from '../MenuTimes';
import DevFormTools from '../DevFormTools';
import { validateMenu } from '../DailyMenu/menuModel';
import { useApiMenuEditor } from './useApiMenuEditor';
import styles from './ApiMenuEditor.module.css';

export default function ApiMenuEditor({
    patient,
    saved,
    onSaved,
    onClose
}: {
    patient: ApiPatient;
    saved?: SavedMenu;
    onSaved: (value: SavedMenu) => void;
    onClose: () => void;
}) {
    const state = useApiMenuEditor(patient, saved, onSaved, onClose);
    return (
        <section
            className={styles.root}
            aria-label="Editor de menú para guardar"
        >
            <h3>
                {saved
                    ? `Editar menú · desde revisión ${saved.revision}`
                    : 'Nuevo menú diario'}
            </h3>
            <p>
                Para {patient.fullName}. Independiente del R24. Solo datos
                ficticios; guardar no aprueba clínicamente ni crea una consulta
                o cita. Salir descarta la captura sin guardar.
            </p>
            {patient.archivedAt && (
                <p role="status">
                    Paciente archivado. La captura se conserva en pantalla, pero
                    no admite nuevas escrituras. Si había un guardado incierto,
                    solo puedes comprobarlo repitiendo exactamente ese envío.
                </p>
            )}
            <Form
                formApiRef={state.formApiRef}
                initialValues={state.initialValues}
                onSubmit={state.handleSubmit}
                validateFields={validateMenu}
                noValidate
                focusOnInvalid
            >
                <fieldset
                    disabled={
                        Boolean(patient.archivedAt) ||
                        Boolean(state.review) ||
                        state.pending ||
                        state.mode !== 'idle'
                    }
                >
                    {import.meta.env.DEV && (
                        <DevFormTools
                            profile="menu"
                            onFillRows={state.fillDevRows}
                        />
                    )}
                    <Input
                        identifier="menu.date"
                        label="Fecha del menú diario"
                        type="date"
                    />
                    <Input
                        identifier="menu.professional"
                        label="Profesional · Nombre mostrado (opcional, no acredita identidad)"
                        maxLength={100}
                    />
                    <MenuTimes />
                    <Textarea
                        identifier="menu.recommendations"
                        label="Recomendaciones del menú (opcional)"
                        maxLength={3000}
                    />
                    <Input
                        identifier="menu.nextReview"
                        label="Próxima revisión del menú (opcional, no agenda cita)"
                        type="date"
                    />
                    <button
                        className={styles.action}
                        type="submit"
                    >
                        Revisar antes de guardar
                    </button>
                </fieldset>
            </Form>
            {state.review && (
                <section aria-label="Confirmar guardado de menú">
                    <h4>Revisa y confirma</h4>
                    <p>
                        Menú del {state.review.date}.{' '}
                        {saved
                            ? 'Se creará una nueva revisión sin borrar las anteriores.'
                            : 'Se creará un menú independiente.'}{' '}
                        Los tiempos excluidos conservan sus borradores sin
                        convertirse en indicaciones.
                    </p>
                    <button
                        className={styles.action}
                        type="button"
                        disabled={
                            Boolean(patient.archivedAt) ||
                            state.pending ||
                            state.mode !== 'idle'
                        }
                        onClick={state.edit}
                    >
                        Volver a editar
                    </button>
                    <button
                        className={styles.action}
                        type="button"
                        disabled={
                            state.pending ||
                            state.mode === 'blocked' ||
                            (Boolean(patient.archivedAt) &&
                                state.mode !== 'uncertain')
                        }
                        onClick={state.save}
                    >
                        {state.pending
                            ? 'Guardando menú…'
                            : state.mode === 'uncertain'
                              ? 'Reintentar el mismo guardado'
                              : 'Confirmar y guardar menú'}
                    </button>
                </section>
            )}
            {state.message && <p role="alert">{state.message}</p>}
            <button
                className={styles.action}
                type="button"
                disabled={state.pending || state.mode === 'uncertain'}
                onClick={state.close}
            >
                Salir del editor
            </button>
        </section>
    );
}
