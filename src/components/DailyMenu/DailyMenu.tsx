import { Form } from 'informed';
import { LuFileText, LuUtensils } from 'react-icons/lu';
import Input from '../Input';
import Textarea from '../Textarea';
import Dialog from '../Dialog';
import ReportPdfPreview from '../ReportPdfPreview';
import MenuMeal from '../MenuMeal';
import DevFormTools from '../DevFormTools';
import { menuMeals, validateMenu } from './menuModel';
import { useDailyMenu } from './useDailyMenu';
import styles from './DailyMenu.module.css';

export default function DailyMenu({
    patient
}: {
    patient: { name?: string; birthDate: string };
}) {
    const {
        formApiRef,
        initialValues,
        arrayRefs,
        fillDevRows,
        open,
        handleToggle,
        preview,
        error,
        handleSubmit,
        closePreview
    } = useDailyMenu(patient);
    return (
        <section
            className={styles.root}
            aria-label="Menú diario independiente"
        >
            <details
                className={styles.disclosure}
                onToggle={handleToggle}
            >
                <summary>
                    <LuUtensils aria-hidden="true" /> Menú diario · Captura y
                    PDF
                </summary>
                <div hidden={!open}>
                    <div className={styles.intro}>
                        <h3>Un menú para un día</h3>
                        <p>
                            Para {patient.name || 'el paciente'}. Captura
                            independiente del R24: no copia alimentos ni usa las
                            fórmulas para prescribir. Usa solo datos ficticios.
                            Este borrador no se guarda ni representa aprobación
                            clínica.
                        </p>
                        <p>
                            Incluye al menos un tiempo y declara los demás como
                            no incluidos. Solo fecha, preparación/alimento,
                            cantidad y unidad son esenciales para los tiempos
                            incluidos. Horarios, profesional, indicaciones y
                            seguimiento son opcionales.
                        </p>
                        <p>
                            Volver a otros pasos conserva el menú; salir de la
                            pantalla lo descarta. La revisión de las seis
                            secciones no confirma ni guarda este menú.
                        </p>
                    </div>
                    <Form
                        formApiRef={formApiRef}
                        initialValues={initialValues}
                        onSubmit={handleSubmit}
                        validateFields={validateMenu}
                        noValidate
                        focusOnInvalid
                        className={styles.form}
                    >
                        {import.meta.env.DEV && (
                            <DevFormTools
                                profile="menu"
                                onFillRows={fillDevRows}
                            />
                        )}
                        <div className={styles.fields}>
                            <Input
                                identifier="menu.date"
                                label="Fecha del menú diario"
                                type="date"
                            />
                            <Input
                                identifier="menu.professional"
                                label="Profesional · Nombre mostrado (opcional)"
                                maxLength={100}
                            />
                        </div>
                        {menuMeals.map((meal) => (
                            <MenuMeal
                                key={meal.id}
                                {...meal}
                                arrayFieldApiRef={arrayRefs[meal.id]}
                            />
                        ))}
                        <Textarea
                            identifier="menu.recommendations"
                            label="Recomendaciones del menú (opcional)"
                            maxLength={3000}
                        />
                        <Input
                            identifier="menu.nextReview"
                            label="Próxima revisión del menú (opcional)"
                            type="date"
                        />
                        {error && <p role="alert">{error}</p>}
                        <button
                            className={styles.preview}
                            type="submit"
                        >
                            <LuFileText aria-hidden="true" /> Revisar PDF del
                            menú diario
                        </button>
                        <p className={styles.note}>
                            Vista previa, descarga e impresión del mismo PDF. No
                            guarda, agenda citas ni añade datos al expediente.
                        </p>
                    </Form>
                </div>
            </details>
            {preview && (
                <Dialog
                    isOpen
                    wide
                    onClose={closePreview}
                    ariaLabel="Vista previa del menú diario"
                >
                    <ReportPdfPreview
                        model={preview}
                        onClose={closePreview}
                    />
                </Dialog>
            )}
        </section>
    );
}
