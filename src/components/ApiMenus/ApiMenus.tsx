import type { ApiPatient } from "../../api/clinical";
import { errorMessage } from "../../api/errors";
import ApiNotice from "../ApiNotice";
import QueryShimmer from "../QueryShimmer";
import ApiMenuEditor from "../ApiMenuEditor";
import Dialog from "../Dialog";
import ReportPdfPreview from "../ReportPdfPreview";
import { menuEntries } from "../DailyMenu/menuModel";
import { useApiMenus, type ApiMenusActions } from "./useApiMenus";
import type { Ref } from "react";
import styles from "./ApiMenus.module.css";
import Pagination from "../Pagination";
import { formatDateOnly } from "../../utils/dateTime";

export default function ApiMenus({
  patient,
  actionsRef,
  hideCreateAction = false,
}: {
  patient: ApiPatient;
  actionsRef?: Ref<ApiMenusActions>;
  hideCreateAction?: boolean;
}) {
  const {
    detail,
    list,
    page,
    editing,
    notice,
    selected,
    error,
    preview,
    closePdf,
    openPdf,
    setPage,
    setSelected,
    onSaved,
    setEditing,
  } = useApiMenus(patient.id, actionsRef);

  const saved = detail.data;

  return (
    <section className={styles.root} aria-label="Menús prescritos guardados">
      <h2>Menús diarios</h2>
      <p className={styles.help}>
        Planes capturados por el profesional, separados del recordatorio de 24
        horas. No se calculan nutrientes ni equivalencias automáticamente.
        Puedes consultar sus revisiones anteriores.
      </p>
      {notice && <p role="status">{notice}</p>}
      {editing ? (
        <ApiMenuEditor
          key={selected.id || "new"}
          patient={patient}
          saved={selected.id ? saved : undefined}
          onSaved={onSaved}
          onClose={() => setEditing(false)}
        />
      ) : (
        <>
          {!patient.archivedAt && !hideCreateAction && (
            <button
              className={styles.action}
              type="button"
              onClick={() => {
                setSelected({ id: "" });
                setEditing(true);
              }}
            >
              Nuevo menú diario
            </button>
          )}
          {list.isPending ? (
            <QueryShimmer kind="history" label="Cargando menús…" />
          ) : list.isError ? (
            <ApiNotice
              error
              title="No pudimos cargar los menús"
              message={errorMessage(list.error)}
              onRetry={() => {
                void list.refetch();
              }}
            />
          ) : (
            <>
              {!list.data.data.length && <p>No hay menús en esta página.</p>}
              <ol className={styles.menuList}>
                {list.data.data.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      aria-pressed={selected.id === row.id}
                      onClick={() => setSelected({ id: row.id })}
                    >
                      <time dateTime={row.date}>
                        {formatDateOnly(row.date)}
                      </time>{" "}
                      <span>Revisión {row.revision}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <Pagination
                page={page}
                pageCount={Math.max(1, Math.ceil(list.data.meta.total / 5))}
                total={list.data.meta.total}
                first={list.data.data.length ? (page - 1) * 5 + 1 : 0}
                last={Math.min(page * 5, list.data.meta.total)}
                itemLabel="menús"
                ariaLabel="Paginación de menús"
                busy={list.isFetching}
                onPageChange={setPage}
              />
            </>
          )}
          {selected.id &&
            (detail.isPending ? (
              <QueryShimmer kind="history" label="Cargando menú guardado…" />
            ) : detail.isError ? (
              <ApiNotice
                error
                title="No pudimos cargar el menú"
                message={errorMessage(detail.error)}
                onRetry={() => {
                  void detail.refetch();
                }}
              />
            ) : (
              saved && (
                <section
                  className={styles.detail}
                  aria-label="Detalle de menú guardado"
                >
                  <h3>
                    Menú del {formatDateOnly(saved.menu.date)} · Revisión{" "}
                    {saved.revision}
                  </h3>
                  <dl className={styles.identity}>
                    <div>
                      <dt>Paciente al guardar</dt>
                      <dd>{saved.patientSnapshot.fullName}</dd>
                    </div>
                    <div>
                      <dt>Fecha de nacimiento guardada</dt>
                      <dd>{formatDateOnly(saved.patientSnapshot.birthDate)}</dd>
                    </div>
                    <div>
                      <dt>Cuenta responsable</dt>
                      <dd>{saved.professionalSnapshot.displayName}</dd>
                    </div>
                  </dl>
                  {menuEntries(saved.menu).map((meal) => (
                    <section className={styles.meal} key={meal.id}>
                      <h4>{meal.label}</h4>
                      {saved.menu.meals[meal.id].status === "included" ? (
                        <>
                          <p className={styles.mealTime}>
                            Horario:{" "}
                            {saved.menu.meals[meal.id].time || "No registrado"}
                          </p>
                          <ul>
                            {saved.menu.meals[meal.id].preparations.map(
                              (row, i) => (
                                <li key={i}>
                                  <h5>{row.name}</h5>
                                  <dl>
                                    {Boolean(row.ingredients?.length) && (
                                      <div>
                                        <dt>Ingredientes</dt>
                                        <dd>
                                          <ul>
                                            {row.ingredients?.map(
                                              (ingredient, ingredientIndex) => (
                                                <li key={ingredientIndex}>
                                                  {ingredient.name}:{" "}
                                                  {ingredient.quantity}{" "}
                                                  {ingredient.unit}
                                                </li>
                                              ),
                                            )}
                                          </ul>
                                        </dd>
                                      </div>
                                    )}
                                    <div>
                                      <dt>Cantidad</dt>
                                      <dd>
                                        {row.quantity} {row.unit}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt>Preparación e indicaciones</dt>
                                      <dd>
                                        {row.instructions ||
                                          "Sin indicaciones registradas."}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt>Sustituciones</dt>
                                      <dd>
                                        {row.substitutions ||
                                          "Sin sustituciones indicadas."}
                                      </dd>
                                    </div>
                                  </dl>
                                </li>
                              ),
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
                          "Sin recomendaciones registradas."}
                      </dd>
                    </div>
                    <div>
                      <dt>Próxima revisión</dt>
                      <dd>{saved.menu.nextReview || "Sin registrar"}</dd>
                    </div>
                  </dl>
                  <p className={styles.help}>
                    La próxima revisión es una referencia: no agenda una cita.
                    El menú no incluye aprobación clínica automática.
                  </p>
                  <button
                    className={styles.action}
                    type="button"
                    disabled={detail.isFetching}
                    onClick={openPdf}
                  >
                    Ver PDF del menú guardado
                  </button>
                  {!patient.archivedAt &&
                    saved.revision === saved.currentRevision && (
                      <button
                        className={styles.action}
                        type="button"
                        disabled={detail.isFetching}
                        onClick={() => setEditing(true)}
                      >
                        Editar menú guardado
                      </button>
                    )}
                  <nav aria-label="Revisiones del menú">
                    <button
                      className={styles.action}
                      disabled={saved.revision <= 1}
                      onClick={() =>
                        setSelected({
                          id: saved.id,
                          revision: saved.revision - 1,
                        })
                      }
                    >
                      Revisión anterior
                    </button>
                    <button
                      className={styles.action}
                      disabled={saved.revision >= saved.currentRevision}
                      onClick={() =>
                        setSelected({
                          id: saved.id,
                          revision: saved.revision + 1,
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
      {error && <p role="alert">{error}</p>}
      {preview && (
        <Dialog isOpen wide onClose={closePdf} ariaLabel="PDF de menú guardado">
          <ReportPdfPreview model={preview} onClose={closePdf} />
        </Dialog>
      )}
    </section>
  );
}
