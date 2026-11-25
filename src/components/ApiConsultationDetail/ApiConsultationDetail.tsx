import { Link, useParams } from 'react-router-dom';
import ApiNotice from '../ApiNotice';
import QueryShimmer from '../QueryShimmer';
import { errorMessage } from '../../api/errors';
import { displayInstant } from '../../api/clinical';
import { useApiConsultationDetail } from './useApiConsultationDetail';
import styles from './ApiConsultationDetail.module.css';
import SavedAssessment from '../SavedAssessment';
import SavedConsultationPdf from '../SavedConsultationPdf';
import ConsultationSection from '../ConsultationSection';
import {
    formatInstantDate,
    formatInstantTime,
    formatTimeZone
} from '../../utils/dateTime';

export default function ApiConsultationDetail({
    id: selectedId
}: {
    id?: string;
}) {
    const { consultationId = '' } = useParams();
    const { query, saved, timeZone } = useApiConsultationDetail(
        selectedId || consultationId
    );
    if (query.isPending)
        return (
            <QueryShimmer
                kind="history"
                label="Cargando detalle de consulta…"
            />
        );
    if (query.isError)
        return (
            <ApiNotice
                error
                title="No pudimos cargar la consulta"
                message={errorMessage(query.error)}
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    const consultation = query.data;
    const measurements = consultation.anthropometry;
    return (
        <section
            className={styles.root}
            aria-label="Detalle de consulta de API"
        >
            <header className={styles.heading}>
                <p>CONSULTA GUARDADA</p>
                <h2>Detalle de consulta</h2>
            </header>
            <dl className={styles.overview}>
                <div>
                    <dt>Fecha y hora</dt>
                    <dd>
                        <time dateTime={consultation.occurredAt}>
                            {formatInstantDate(
                                consultation.occurredAt,
                                timeZone
                            )}
                            ,{' '}
                            {formatInstantTime(
                                consultation.occurredAt,
                                timeZone
                            )}{' '}
                            h
                        </time>
                    </dd>
                </div>
                <div>
                    <dt>Zona horaria</dt>
                    <dd>{formatTimeZone(timeZone)}</dd>
                </div>
            </dl>
            <ConsultationSection
                title="Motivo de la consulta"
                defaultOpen
            >
                <p className={styles.reason}>{consultation.reason}</p>
            </ConsultationSection>
            {saved && (
                <p role="status">
                    Consulta y evaluación guardadas juntas en el servidor. No
                    equivale a aprobación clínica ni guarda un menú o una cita.
                </p>
            )}
            {query.isFetching && <p role="status">Actualizando consulta…</p>}
            <SavedConsultationPdf
                key={consultation.id}
                consultation={consultation}
                updating={query.isFetching}
            />
            {consultation.assessmentVersion ? (
                consultation.assessmentVersion === 1 &&
                consultation.assessment ? (
                    <SavedAssessment
                        data={consultation.assessment}
                        collapsible
                    />
                ) : (
                    <p role="alert">
                        La evaluación está guardada, pero esta versión del
                        cliente no puede mostrar su formato. No se sustituirá
                        por datos vacíos.
                    </p>
                )
            ) : (
                <ConsultationSection title="Mediciones registradas">
                    {measurements ? (
                        <>
                            <p>
                                Fecha:{' '}
                                {displayInstant(
                                    measurements.measuredAt,
                                    timeZone
                                )}
                            </p>
                            <dl>
                                <div>
                                    <dt>Peso</dt>
                                    <dd>{measurements.weightKg} kg</dd>
                                </div>
                                <div>
                                    <dt>Talla</dt>
                                    <dd>{measurements.heightCm} cm</dd>
                                </div>
                                <div>
                                    <dt>Cintura</dt>
                                    <dd>
                                        {measurements.waistCm === null
                                            ? 'No registrada'
                                            : `${measurements.waistCm} cm`}
                                    </dd>
                                </div>
                                <div>
                                    <dt>Cadera</dt>
                                    <dd>
                                        {measurements.hipCm === null
                                            ? 'No registrada'
                                            : `${measurements.hipCm} cm`}
                                    </dd>
                                </div>
                            </dl>
                        </>
                    ) : (
                        <p>
                            No hay mediciones registradas. No se sustituyen por
                            ceros.
                        </p>
                    )}
                </ConsultationSection>
            )}
            <ConsultationSection title="Cálculos del servidor">
                {consultation.calculations.length ? (
                    <dl>
                        {consultation.calculations.map((result) => (
                            <div
                                key={`${result.methodCode}-${result.methodVersion}`}
                            >
                                <dt>
                                    {result.methodCode} · Versión{' '}
                                    {result.methodVersion}
                                </dt>
                                <dd>
                                    {result.value} {result.unit}
                                </dd>
                            </div>
                        ))}
                    </dl>
                ) : (
                    <p>Sin cálculos registrados.</p>
                )}
            </ConsultationSection>
            <ConsultationSection title="Notas">
                <p>{consultation.notes || 'Sin notas registradas.'}</p>
            </ConsultationSection>
            <p className={styles.notice}>
                Requiere revisión profesional. Las consultas históricas muestran
                únicamente la información que se guardó.
            </p>
            <details className={styles.technical}>
                <summary>Detalles técnicos de la consulta</summary>
                <dl>
                    <div>
                        <dt>Identificador de la consulta</dt>
                        <dd>{consultation.id}</dd>
                    </div>
                    <div>
                        <dt>Identificador del paciente</dt>
                        <dd>{consultation.patientId}</dd>
                    </div>
                </dl>
            </details>
            <Link to={`/dashboard/pacientes/${consultation.patientId}`}>
                Ver expediente del paciente
            </Link>
        </section>
    );
}
