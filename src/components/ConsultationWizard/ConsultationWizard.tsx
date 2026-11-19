import { Link } from 'react-router-dom';
import { formatLocalDateTime, formatTimeZone } from '../../utils/dateTime';
import { LuArrowLeft, LuFlaskConical } from 'react-icons/lu';
import Dialog from '../Dialog';
import AssessmentNavigation from '../AssessmentNavigation';
import ConsultationInformation from '../ConsultationInformation';
import Anthropometry from '../Anthropometry';
import Biochemistry from '../Biochemistry';
import DietaryRecall from '../DietaryRecall';
import Habits from '../Habits';
import AssessmentFormulas from '../AssessmentFormulas';
import AssessmentReport from '../AssessmentReport';
import BiochemistryReview from '../BiochemistryReview';
import { consultationSteps } from '../ConsultationRegistration/consultationSteps';
import { useConsultationWizard } from './useConsultationWizard';
import styles from './ConsultationWizard.module.css';
import type {
    ConsultationPatient,
    ConsultationReview
} from './consultationModel';

export default function ConsultationWizard({
    patient: patientOverride,
    onSave,
    busy = false,
    saveMessage = '',
    saveState = 'idle'
}: {
    patient?: ConsultationPatient;
    onSave?: (review: ConsultationReview) => void;
    busy?: boolean;
    saveMessage?: string;
    saveState?: 'idle' | 'uncertain' | 'blocked';
}) {
    const {
        patient,
        headingRef,
        panelHeadingRef,
        timeZone,
        review,
        closeReview,
        section,
        completed,
        context,
        selectSection,
        informationChanged,
        anthropometryChanged,
        biochemistryChanged,
        recallChanged,
        habitsChanged,
        formulasChanged,
        completeInformation,
        completeAnthropometry,
        completeBiochemistry,
        completeRecall,
        completeHabits,
        completeFormulas,
        capture
    } = useConsultationWizard(patientOverride);
    const api = Boolean(onSave);
    const close = () => {
        if (!busy && saveState !== 'uncertain') closeReview();
    };
    const recordUrl = patient
        ? `/dashboard/pacientes/${patient.id}`
        : '/dashboard/pacientes';
    if (!patient || patient.status === 'archived')
        return (
            <section className={styles.unavailable}>
                <h1
                    ref={headingRef}
                    tabIndex={-1}
                >
                    {patient ? 'Paciente archivado' : 'Paciente no encontrado'}
                </h1>
                <p>
                    {patient
                        ? 'El historial se conserva visible, pero no se pueden crear consultas nuevas.'
                        : 'Este identificador no pertenece al directorio de demostración.'}
                </p>
                <Link
                    className={styles.back}
                    to={recordUrl}
                >
                    <LuArrowLeft aria-hidden="true" />
                    {patient ? 'Volver al expediente' : 'Volver a pacientes'}
                </Link>
            </section>
        );
    return (
        <>
            <Link
                className={styles.back}
                to={recordUrl}
            >
                <LuArrowLeft aria-hidden="true" /> Volver al expediente
            </Link>
            <header className={styles.heading}>
                <p>ACOMPAÑAMIENTO NUTRICIONAL</p>
                <h1
                    ref={headingRef}
                    tabIndex={-1}
                >
                    Nueva consulta
                </h1>
                <span>
                    {patient.name} · {patient.id} · Nacimiento:{' '}
                    {patient.birthDate}
                </span>
            </header>
            <p className={styles.demoNote}>
                <LuFlaskConical aria-hidden="true" />{' '}
                {api
                    ? 'API · Usa datos ficticios. Los seis pasos se guardarán juntos únicamente al confirmar Guardar consulta. Las exclusiones conservan sus borradores sin incorporarlos a cálculos. Guardar no equivale a aprobación clínica.'
                    : 'Seis pasos con datos ficticios. No se enviarán ni se añadirán al historial. La ficha del paciente es de referencia; no se vuelve a registrar.'}
            </p>
            <fieldset
                disabled={busy || saveState !== 'idle'}
                className={styles.captureLock}
            >
                <div className={styles.layout}>
                    <AssessmentNavigation
                        steps={consultationSteps}
                        completed={completed}
                        current={section}
                        onSelect={selectSection}
                        label="Secciones de la consulta"
                    />
                    <section
                        id="assessment-panel"
                        className={styles.panel}
                        aria-labelledby="consultation-panel-title"
                    >
                        <header className={styles.panelHeading}>
                            <p>
                                {api
                                    ? 'API · CAPTURA SIN GUARDAR'
                                    : 'DEMOSTRACIÓN · SIN GUARDAR'}
                            </p>
                            <h2
                                id="consultation-panel-title"
                                ref={panelHeadingRef}
                                tabIndex={-1}
                            >
                                {
                                    consultationSteps.find(
                                        (step) => step.id === section
                                    )?.label
                                }
                            </h2>
                            <span>
                                Se conservan tus borradores al volver. Editar
                                una sección confirmada exige revisar de nuevo
                                los pasos siguientes. Salir de esta pantalla
                                descarta la captura.
                            </span>
                        </header>
                        <div hidden={section !== 'information'}>
                            <section aria-label="Ficha de referencia del paciente">
                                <dl className={styles.summary}>
                                    <div>
                                        <dt>Correo</dt>
                                        <dd>{patient.email}</dd>
                                    </div>
                                    <div>
                                        <dt>Teléfono</dt>
                                        <dd>{patient.phone}</dd>
                                    </div>
                                    <div>
                                        <dt>Ocupación</dt>
                                        <dd>
                                            {patient.occupation ||
                                                'Sin registrar'}
                                        </dd>
                                    </div>
                                </dl>
                            </section>
                            <ConsultationInformation
                                optionalMeasurementTime={api}
                                birthDate={api ? patient.birthDate : undefined}
                                cancelUrl={recordUrl}
                                onComplete={completeInformation}
                                onValueChange={informationChanged}
                            />
                        </div>
                        <div hidden={section !== 'anthropometry'}>
                            <Anthropometry
                                measurementTime={
                                    api
                                        ? (context.evaluation?.measuredAt ?? '')
                                        : undefined
                                }
                                onComplete={completeAnthropometry}
                                onBack={() => selectSection('information')}
                                onValueChange={anthropometryChanged}
                            />
                        </div>
                        <div hidden={section !== 'biochemistry'}>
                            <Biochemistry
                                onCapture={(draft) =>
                                    capture('biochemistry', draft)
                                }
                                onComplete={completeBiochemistry}
                                onBack={() => selectSection('anthropometry')}
                                onValueChange={biochemistryChanged}
                            />
                        </div>
                        <div hidden={section !== 'recall'}>
                            <DietaryRecall
                                onCapture={(draft) => capture('recall', draft)}
                                onComplete={completeRecall}
                                onBack={() => selectSection('biochemistry')}
                                onValueChange={recallChanged}
                            />
                        </div>
                        {context.recall.availability && (
                            <div hidden={section !== 'habits'}>
                                <Habits
                                    onCapture={(draft) =>
                                        capture('habits', draft)
                                    }
                                    weight={
                                        [
                                            'notPerformed',
                                            'unavailable'
                                        ].includes(
                                            String(
                                                context.measurements
                                                    .measurementAvailability
                                            )
                                        )
                                            ? undefined
                                            : context.measurements.weight
                                    }
                                    onComplete={completeHabits}
                                    onBack={() => selectSection('recall')}
                                    onValueChange={habitsChanged}
                                />
                            </div>
                        )}
                        {context.habits.availability && (
                            <div hidden={section !== 'reports'}>
                                <AssessmentFormulas
                                    allowDailyMenu={!api}
                                    onCapture={(draft) =>
                                        capture('formulas', draft)
                                    }
                                    consultation
                                    context={context}
                                    onComplete={completeFormulas}
                                    onBack={() => selectSection('habits')}
                                    onValueChange={formulasChanged}
                                />
                            </div>
                        )}
                        {completed.length === 6 && (
                            <p
                                className={styles.demoNote}
                                role="status"
                            >
                                {api
                                    ? 'Seis secciones revisadas. Solo Guardar consulta las enviará juntas; la revisión no equivale a aprobación clínica.'
                                    : 'Seis secciones revisadas en demostración. No se creó una consulta ni se modificó el expediente. No equivale a aprobación clínica.'}
                            </p>
                        )}
                    </section>
                </div>
            </fieldset>
            {saveMessage && !review && (
                <p
                    role="alert"
                    className={styles.demoNote}
                >
                    {saveMessage}
                </p>
            )}
            {review && (
                <Dialog
                    isOpen
                    onClose={close}
                    ariaLabel="Revisar consulta"
                >
                    <div className={styles.review}>
                        <h2>Revisa la consulta</h2>
                        <p className={styles.description}>
                            {patient.name}.{' '}
                            {saveState === 'uncertain'
                                ? 'El servidor pudo haber guardado la consulta, pero no recibimos confirmación. Reintenta solo este mismo envío.'
                                : busy
                                  ? 'Guardado en curso: espera la confirmación del servidor.'
                                  : api
                                    ? 'Revisión de los seis pasos. Esta vista no constituye una confirmación de guardado.'
                                    : 'Vista previa: no se ha guardado ni enviado información.'}
                        </p>
                        <dl className={styles.summary}>
                            <div>
                                <dt>Fecha y hora de consulta</dt>
                                <dd>
                                    {formatLocalDateTime(
                                        review.info.occurredAt
                                    )}{' '}
                                    ({formatTimeZone(timeZone)})
                                </dd>
                            </div>
                            <div>
                                <dt>Fecha y hora de mediciones declarada</dt>
                                <dd>
                                    {formatLocalDateTime(
                                        review.info.measuredAt
                                    )}{' '}
                                    ({formatTimeZone(timeZone)})
                                </dd>
                            </div>
                            <div>
                                <dt>Motivo de consulta</dt>
                                <dd>{review.info.reason}</dd>
                            </div>
                            <div>
                                <dt>Signos y síntomas referidos</dt>
                                <dd>
                                    {review.info.symptoms.join(', ') ||
                                        'No registrados (no confirma ausencia)'}
                                </dd>
                            </div>
                            <div>
                                <dt>Notas</dt>
                                <dd>
                                    {review.info.notes ||
                                        'Sin notas registradas.'}
                                </dd>
                            </div>
                        </dl>
                        <AssessmentReport
                            context={review.context}
                            data={review.formulas}
                            document="anthropometry"
                        />
                        <BiochemistryReview data={review.biochemistry} />
                        <AssessmentReport
                            context={review.context}
                            data={review.formulas}
                            document="diet"
                        />
                        {api && (
                            <p>
                                Se conservarán las capturas de las cinco
                                secciones, síntomas y notas. El servidor
                                calculará los resultados disponibles al guardar;
                                esta vista es una estimación local. La
                                instantánea del cliente queda como referencia,
                                no determina los resultados guardados por el
                                servidor. Métodos pendientes y datos faltantes
                                no obtienen resultados. No equivale a aprobación
                                clínica.
                            </p>
                        )}
                        {saveMessage && (
                            <p
                                role="alert"
                                className={styles.demoNote}
                            >
                                {saveMessage}
                            </p>
                        )}
                        <button
                            className={styles.primary}
                            type="button"
                            disabled={busy || saveState === 'uncertain'}
                            onClick={close}
                        >
                            Volver al formulario
                        </button>
                        {onSave && (
                            <button
                                className={styles.primary}
                                type="button"
                                disabled={busy || saveState === 'blocked'}
                                aria-busy={busy}
                                onClick={() => onSave(review)}
                            >
                                {busy
                                    ? 'Guardando consulta…'
                                    : saveState === 'uncertain'
                                      ? 'Reintentar el mismo guardado'
                                      : 'Guardar consulta'}
                            </button>
                        )}
                        {api ? (
                            <Link
                                className={styles.returnLink}
                                to={recordUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Comprobar expediente en otra pestaña
                            </Link>
                        ) : (
                            <Link
                                className={styles.returnLink}
                                to={recordUrl}
                            >
                                Volver al expediente sin guardar
                            </Link>
                        )}
                    </div>
                </Dialog>
            )}
        </>
    );
}
