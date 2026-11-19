import type { ApiPatient } from '../../api/clinical';
import { errorMessage } from '../../api/errors';
import ApiNotice from '../ApiNotice';
import QueryShimmer from '../QueryShimmer';
import ApiMenuEditor from '../ApiMenuEditor';
import Dialog from '../Dialog';
import ReportPdfPreview from '../ReportPdfPreview';
import { menuMeals } from '../DailyMenu/menuModel';
import { useApiMenus } from './useApiMenus';
import styles from './ApiMenus.module.css';
import Pagination from '../Pagination';
import { formatDateOnly } from '../../utils/dateTime';

export default function ApiMenus({ patient }: { patient: ApiPatient }) {
    const s = useApiMenus(patient.id);
    const saved = s.detail.data;
    return (
        <section
            className={styles.root}
            aria-label="Menús prescritos guardados"
        >
            <h2>Menús diarios</h2>
            <p className={styles.help}>
                Planes capturados por el profesional, separados del recordatorio
                de 24 horas. No se calculan nutrientes ni equivalencias
                automáticamente. Puedes consultar sus revisiones anteriores.
            </p>
            {s.notice && <p role="status">{s.notice}</p>}
            {s.editing ? (
                <ApiMenuEditor
                    key={s.selected.id || 'new'}
                    patient={patient}
                    saved={s.selected.id ? saved : undefined}
                    onSaved={s.onSaved}
                    onClose={() => s.setEditing(false)}
                />
            ) : (
                <>
                    {!patient.archivedAt && (
                        <button
                            type="button"
                            onClick={() => {
                                s.setSelected({ id: '' });
                                s.setEditing(true);
                            }}
                        >
                            Nuevo menú diario
                        </button>
                    )}
                    {s.list.isPending ? (
                        <QueryShimmer
                            kind="history"
                            label="Cargando menús…"
                        />
                    ) : s.list.isError ? (
                        <ApiNotice
                            error
                            title="No pudimos cargar los menús"
                            message={errorMessage(s.list.error)}
                            onRetry={() => {
                                void s.list.refetch();
                            }}
                        />
                    ) : (
                        <>
                            {!s.list.data.data.length && (
                                <p>No hay menús en esta página.</p>
                            )}
                            <ol className={styles.menuList}>
                                {s.list.data.data.map((row) => (
                                    <li key={row.id}>
                                        <button
                                            type="button"
                                            aria-pressed={
                                                s.selected.id === row.id
                                            }
                                            onClick={() =>
                                                s.setSelected({ id: row.id })
                                            }
                                        >
                                            <time dateTime={row.date}>
                                                {formatDateOnly(row.date)}
                                            </time>{' '}
                                            <span>Revisión {row.revision}</span>
                                        </button>
                                    </li>
                                ))}
                            </ol>
                            <Pagination
                                page={s.page}
                                pageCount={Math.max(
                                    1,
                                    Math.ceil(s.list.data.meta.total / 5)
                                )}
                                total={s.list.data.meta.total}
                                first={
                                    s.list.data.data.length
                                        ? (s.page - 1) * 5 + 1
                                        : 0
                                }
                                last={Math.min(
                                    s.page * 5,
                                    s.list.data.meta.total
                                )}
                                itemLabel="menús"
                                ariaLabel="Paginación de menús"
                                busy={s.list.isFetching}
                                onPageChange={s.setPage}
                            />
                        </>
                    )}
                    {s.selected.id &&
                        (s.detail.isPending ? (
                            <QueryShimmer
                                kind="history"
                                label="Cargando menú guardado…"
                            />
                        ) : s.detail.isError ? (
                            <ApiNotice
                                error
                                title="No pudimos cargar el menú"
                                message={errorMessage(s.detail.error)}
                                onRetry={() => {
                                    void s.detail.refetch();
                                }}
                            />
                        ) : (
                            saved && (
                                <section
                                    className={styles.detail}
                                    aria-label="Detalle de menú guardado"
                                >
                                    <h3>
                                        Menú del{' '}
                                        {formatDateOnly(saved.menu.date)} ·
                                        Revisión {saved.revision}
                                    </h3>
                                    <dl className={styles.identity}>
                                        <div>
                                            <dt>Paciente al guardar</dt>
                                            <dd>
                                                {saved.patientSnapshot.fullName}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>
                                                Fecha de nacimiento guardada
                                            </dt>
                                            <dd>
                                                {formatDateOnly(
                                                    saved.patientSnapshot
                                                        .birthDate
                                                )}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Cuenta responsable</dt>
                                            <dd>
                                                {
                                                    saved.professionalSnapshot
                                                        .displayName
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                    {menuMeals.map((meal) => (
                                        <section
                                            className={styles.meal}
                                            key={meal.id}
                                        >
                                            <h4>{meal.label}</h4>
                                            {saved.menu.meals[meal.id]
                                                .status === 'included' ? (
                                                <>
                                                    <p
                                                        className={
                                                            styles.mealTime
                                                        }
                                                    >
                                                        Horario:{' '}
                                                        {saved.menu.meals[
                                                            meal.id
                                                        ].time ||
                                                            'No registrado'}
                                                    </p>
                                                    <ul>
                                                        {saved.menu.meals[
                                                            meal.id
                                                        ].preparations.map(
                                                            (row, i) => (
                                                                <li key={i}>
                                                                    <h5>
                                                                        {
                                                                            row.name
                                                                        }
                                                                    </h5>
                                                                    <dl>
                                                                        <div>
                                                                            <dt>
                                                                                Cantidad
                                                                            </dt>
                                                                            <dd>
                                                                                {
                                                                                    row.quantity
                                                                                }{' '}
                                                                                {
                                                                                    row.unit
                                                                                }
                                                                            </dd>
                                                                        </div>
                                                                        <div>
                                                                            <dt>
                                                                                Preparación
                                                                                e
                                                                                indicaciones
                                                                            </dt>
                                                                            <dd>
                                                                                {row.instructions ||
                                                                                    'Sin indicaciones registradas.'}
                                                                            </dd>
                                                                        </div>
                                                                        <div>
                                                                            <dt>
                                                                                Sustituciones
                                                                            </dt>
                                                                            <dd>
                                                                                {row.substitutions ||
                                                                                    'Sin sustituciones indicadas.'}
                                                                            </dd>
                                                                        </div>
                                                                    </dl>
                                                                </li>
                                                            )
                                                        )}
                                                    </ul>
                                                </>
                                            ) : (
                                                <p>No incluido en este menú.</p>
                                            )}
                                        </section>
                                    ))}
                                    <dl className={styles.followUp}>
                                        <div>
                                            <dt>Recomendaciones</dt>
                                            <dd>
                                                {saved.menu.recommendations ||
                                                    'Sin recomendaciones registradas.'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Próxima revisión</dt>
                                            <dd>
                                                {saved.menu.nextReview ||
                                                    'Sin registrar'}
                                            </dd>
                                        </div>
                                    </dl>
                                    <p className={styles.help}>
                                        La próxima revisión es una referencia:
                                        no agenda una cita. El menú no incluye
                                        aprobación clínica automática.
                                    </p>
                                    <button
                                        type="button"
                                        disabled={s.detail.isFetching}
                                        onClick={s.openPdf}
                                    >
                                        Ver PDF del menú guardado
                                    </button>
                                    {!patient.archivedAt &&
                                        saved.revision ===
                                            saved.currentRevision && (
                                            <button
                                                type="button"
                                                disabled={s.detail.isFetching}
                                                onClick={() =>
                                                    s.setEditing(true)
                                                }
                                            >
                                                Editar menú guardado
                                            </button>
                                        )}
                                    <nav aria-label="Revisiones del menú">
                                        <button
                                            disabled={saved.revision <= 1}
                                            onClick={() =>
                                                s.setSelected({
                                                    id: saved.id,
                                                    revision: saved.revision - 1
                                                })
                                            }
                                        >
                                            Revisión anterior
                                        </button>
                                        <button
                                            disabled={
                                                saved.revision >=
                                                saved.currentRevision
                                            }
                                            onClick={() =>
                                                s.setSelected({
                                                    id: saved.id,
                                                    revision: saved.revision + 1
                                                })
                                            }
                                        >
                                            Revisión siguiente
                                        </button>
                                    </nav>
                                </section>
                            )
                        ))}
                </>
            )}
            {s.error && <p role="alert">{s.error}</p>}
            {s.preview && (
                <Dialog
                    isOpen
                    wide
                    onClose={s.closePdf}
                    ariaLabel="PDF de menú guardado"
                >
                    <ReportPdfPreview
                        model={s.preview}
                        onClose={s.closePdf}
                    />
                </Dialog>
            )}
        </section>
    );
}
