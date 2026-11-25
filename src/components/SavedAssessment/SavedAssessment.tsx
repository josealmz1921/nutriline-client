import type { SavedAssessment as SavedData } from '../../api/assessment';
import { measurements, measurementStates } from '../Anthropometry/measurements';
import { reviewBiochemistry } from '../Biochemistry/biochemistryModel';
import BiochemistryReview from '../BiochemistryReview';
import { recallMeals, reviewRecall } from '../DietaryRecall/recallModel';
import { habitNumbers, reviewHabits } from '../Habits/habitsModel';
import { reviewFormulas } from '../AssessmentFormulas/formulaModel';
import FormulaReview from '../FormulaReview';
import ConsultationSection from '../ConsultationSection';
import styles from './SavedAssessment.module.css';
import {
    formatDateOnly,
    formatLocalDateTime,
    formatTimeZone
} from '../../utils/dateTime';

const availability = (value: unknown) =>
    value === 'notPerformed'
        ? 'No realizado (declarado)'
        : value === 'unavailable'
          ? 'No disponible (declarado)'
          : 'Capturado';
const text = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value : 'Sin registrar';
export default function SavedAssessment({
    data,
    collapsible = false
}: {
    data: SavedData;
    collapsible?: boolean;
}) {
    const c = data.captures;
    const recall = reviewRecall(c.recall);
    const habits = reviewHabits(c.habits);
    const formulas = reviewFormulas(c.formulas);
    const measured = c.anthropometry.measurementAvailability === 'captured';
    const server = data.serverCalculations;
    const supported = server?.engineVersion === 'nutriline-server-assessment-1';
    const results = server ? (supported ? server.results : []) : data.results;
    return (
        <article
            className={
                collapsible
                    ? `${styles.root} ${styles.collapsible}`
                    : styles.root
            }
            aria-label="Evaluación guardada"
        >
            <header>
                <h2>Evaluación guardada</h2>
                {server ? (
                    <>
                        <p className={styles.help}>
                            Resultados calculados por el servidor al guardar. No
                            se recalculan al abrir. No constituyen aprobación
                            clínica, diagnóstico ni prescripción.
                        </p>
                        {!supported && (
                            <p role="alert">
                                Este cliente no admite la versión del motor
                                guardado. Los resultados no se sustituyen por
                                cálculos locales ni por la instantánea del
                                cliente.
                            </p>
                        )}
                    </>
                ) : (
                    <p className={styles.help}>
                        Resultados históricos conservados; no recalculados al
                        abrir ni presentados como verificados por el servidor.
                        Requieren revisión profesional.
                    </p>
                )}
                <dl className={styles.captureDetails}>
                    <div>
                        <dt>Paciente al guardar</dt>
                        <dd>{data.patientSnapshot.fullName}</dd>
                    </div>
                    <div>
                        <dt>Fecha de nacimiento guardada</dt>
                        <dd>
                            {formatDateOnly(data.patientSnapshot.birthDate)}
                        </dd>
                    </div>
                    <div>
                        <dt>Zona horaria</dt>
                        <dd>
                            <span title={data.timeZone}>
                                {formatTimeZone(data.timeZone)}
                            </span>
                        </dd>
                    </div>
                    <div>
                        <dt>Fecha y hora de medición</dt>
                        <dd>
                            {data.localTimes.measuredAt ? (
                                <time dateTime={data.localTimes.measuredAt}>
                                    {formatLocalDateTime(
                                        data.localTimes.measuredAt
                                    )}
                                </time>
                            ) : (
                                'Sin fecha: mediciones no realizadas/no disponibles'
                            )}
                        </dd>
                    </div>
                </dl>
            </header>
            <ConsultationSection
                title="Signos y síntomas referidos"
                collapsible={collapsible}
            >
                <p>
                    {data.symptoms.length
                        ? data.symptoms.join(', ')
                        : 'No registrados; no confirma ausencia.'}
                </p>
            </ConsultationSection>
            <ConsultationSection
                title="Antropometría"
                collapsible={collapsible}
            >
                <p>
                    {availability(c.anthropometry.measurementAvailability)}.
                    Ausente no equivale a cero.
                </p>
                {measured && (
                    <>
                        <p>
                            Estado de medición:{' '}
                            {measurementStates.find(
                                (item) =>
                                    item.value ===
                                    c.anthropometry.measurementState
                            )?.label ?? 'Sin registrar'}
                        </p>
                        <dl>
                            {[
                                ...measurements,
                                {
                                    id: 'supraspinale',
                                    label: 'Pliegue supraespinal',
                                    unit: 'mm'
                                }
                            ].map((field) => (
                                <div key={field.id}>
                                    <dt>{field.label}</dt>
                                    <dd>
                                        {text(c.anthropometry[field.id])}
                                        {c.anthropometry[field.id]
                                            ? ` ${field.unit}`
                                            : ''}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </>
                )}
            </ConsultationSection>
            {collapsible ? (
                <ConsultationSection title="Bioquímica">
                    <BiochemistryReview
                        data={reviewBiochemistry(c.biochemistry)}
                    />
                </ConsultationSection>
            ) : (
                <BiochemistryReview data={reviewBiochemistry(c.biochemistry)} />
            )}
            <ConsultationSection
                title="Recordatorio de 24 horas"
                collapsible={collapsible}
            >
                <p>
                    {availability(recall.availability)}. Describe consumo
                    declarado, no una dieta prescrita.
                </p>
                {recall.availability === 'captured' &&
                    recallMeals.map((meal) => (
                        <section key={meal.id}>
                            <h4>{meal.label}</h4>
                            <p>
                                {recall.meals[meal.id].status === 'notConsumed'
                                    ? 'Sin consumo (declarado)'
                                    : recall.meals[meal.id].status ===
                                        'unavailable'
                                      ? 'Información no disponible'
                                      : 'Consumo declarado'}
                            </p>
                            {recall.meals[meal.id].preparations.map(
                                (prep, index) => (
                                    <div key={index}>
                                        <h5>{prep.name}</h5>
                                        <ul>
                                            {prep.foods.map(
                                                (food, foodIndex) => (
                                                    <li key={foodIndex}>
                                                        {food.name} ·{' '}
                                                        {food.quantity}{' '}
                                                        {food.unit} ·
                                                        Referencia:{' '}
                                                        {food.catalogId}
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                    </div>
                                )
                            )}
                        </section>
                    ))}
            </ConsultationSection>
            <ConsultationSection
                title="Hábitos y actividad física"
                collapsible={collapsible}
            >
                <p>{availability(habits.availability)}</p>
                {habits.availability === 'captured' && (
                    <>
                        <dl>
                            <div>
                                <dt>Alimentos que prefiere</dt>
                                <dd>{text(habits.preferred)}</dd>
                            </div>
                            <div>
                                <dt>Alimentos que no le gustan</dt>
                                <dd>{text(habits.disliked)}</dd>
                            </div>
                            {habitNumbers.map((field) => (
                                <div key={field.id}>
                                    <dt>{field.label}</dt>
                                    <dd>{text(habits[field.id])}</dd>
                                </div>
                            ))}
                            <div>
                                <dt>Nivel declarado</dt>
                                <dd>{text(habits.activityLevel)}</dd>
                            </div>
                        </dl>
                        <p>
                            {habits.activityStatus === 'none'
                                ? 'Ninguna actividad (declarado)'
                                : habits.activityStatus === 'unavailable'
                                  ? 'Actividad no disponible'
                                  : 'Actividades declaradas'}
                        </p>
                        <ul>
                            {habits.activities.map((row, index) => (
                                <li key={index}>
                                    {row.name} · {row.duration} {row.unit} ·
                                    MET: {text(row.met)} · Fuente:{' '}
                                    {text(row.source)}
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </ConsultationSection>
            <ConsultationSection
                title={`Resultados numéricos guardados${server ? ' · Servidor' : ' · Cliente histórico'}`}
                collapsible={collapsible}
            >
                <p>
                    El cálculo no verifica la aplicabilidad clínica. Subtotales
                    R24 permanecen separados de totales completos; los métodos
                    pendientes siguen sin resultado.
                </p>
                <dl>
                    {results
                        .filter((row) => row.group !== 'formulas')
                        .map((row) => (
                            <div key={`${row.group}:${row.id}`}>
                                <dt>
                                    {row.label} ·{' '}
                                    {row.group === 'recall'
                                        ? 'R24'
                                        : row.group === 'activities'
                                          ? 'Actividad'
                                          : 'Antropometría'}
                                </dt>
                                <dd>
                                    {row.value === null
                                        ? 'Sin resultado'
                                        : `${row.value.toLocaleString('es-MX', { maximumFractionDigits: 6 })} ${row.unit}`}
                                </dd>
                                {row.group === 'recall' && (
                                    <dd>
                                        Subtotal conocido:{' '}
                                        {row.subtotal == null
                                            ? 'No disponible'
                                            : `${row.subtotal.toLocaleString('es-MX', { maximumFractionDigits: 6 })} ${row.unit}`}
                                    </dd>
                                )}
                                <dd>{row.detail}</dd>
                            </div>
                        ))}
                </dl>
            </ConsultationSection>
            {(!server || supported) &&
                (collapsible ? (
                    <ConsultationSection title="Fórmulas de evaluación">
                        <FormulaReview
                            data={formulas}
                            results={results.filter(
                                (row) => row.group === 'formulas'
                            )}
                        />
                    </ConsultationSection>
                ) : (
                    <FormulaReview
                        data={formulas}
                        results={results.filter(
                            (row) => row.group === 'formulas'
                        )}
                    />
                ))}
            {server && (
                <details>
                    <summary>
                        Trazabilidad de cálculo e instantánea original del
                        cliente
                    </summary>
                    <p>
                        La instantánea del cliente se conserva como referencia,
                        pero no determina los resultados del servidor. Las
                        entradas son las capturas originales y el nacimiento del
                        paciente al guardar.
                    </p>
                    <p>
                        Hash de entradas: {server.inputsHash} · Aritmética:{' '}
                        {server.arithmetic}
                    </p>
                    <pre>
                        {JSON.stringify(
                            {
                                serverCalculations: server,
                                clientSnapshot: {
                                    engineVersion: data.engineVersion,
                                    results: data.results
                                }
                            },
                            null,
                            2
                        )}
                    </pre>
                </details>
            )}
            <details>
                <summary>
                    Ver captura original conservada, incluidos borradores
                    excluidos
                </summary>
                <p>
                    Solo trazabilidad. Los campos excluidos no alimentan
                    cálculos ni se convierten en hallazgos. Esta transcripción
                    no es un documento clínico ni una prescripción.
                </p>
                <p>
                    Versión de captura: {data.schemaVersion} · Motor del
                    cliente: {data.engineVersion}
                </p>
                <pre>{JSON.stringify(c, null, 2)}</pre>
            </details>
            <p>
                No incluye menú prescrito ni cita. Los PDF generados durante la
                captura siguen siendo borradores locales.
            </p>
        </article>
    );
}
