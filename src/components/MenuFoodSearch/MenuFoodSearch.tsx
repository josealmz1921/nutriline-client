import { errorMessage } from '../../api/errors';
import type { MenuIngredient } from '../DailyMenu/menuModel';
import { useMenuFoodSearch } from './useMenuFoodSearch';
import styles from './MenuFoodSearch.module.css';

export default function MenuFoodSearch({
    id,
    full,
    onSelect
}: {
    id: string;
    full: boolean;
    onSelect: (ingredient: MenuIngredient) => void;
}) {
    const state = useMenuFoodSearch(onSelect);
    return (
        <div className={styles.root}>
            <p className={styles.help}>
                Catálogo histórico sin validación clínica. Revisa las
                referencias antes de usarlas; no se calculan nutrientes ni
                equivalencias.
            </p>
            {!state.authenticated ? (
                <p>
                    Inicia sesión para buscar ingredientes. Puedes continuar
                    capturando la preparación manualmente.
                </p>
            ) : (
                <>
                    <label htmlFor={`${id}-search`}>Buscar ingredientes</label>
                    <div className={styles.search}>
                        <input
                            id={`${id}-search`}
                            className={styles.input}
                            value={state.search}
                            maxLength={100}
                            placeholder="Ej. manzana, arroz, leche"
                            onChange={(event) =>
                                state.setSearch(event.target.value)
                            }
                            onKeyDown={state.searchKeyDown}
                        />
                        <button
                            type="button"
                            className={styles.action}
                            disabled={state.search.trim().length < 2}
                            onClick={state.submit}
                        >
                            Buscar alimentos
                        </button>
                    </div>
                    {full && (
                        <p role="status">
                            Máximo 50 ingredientes por preparación.
                        </p>
                    )}
                    {state.query.isFetching && (
                        <p role="status">Buscando alimentos…</p>
                    )}
                    {state.query.isError && (
                        <div role="alert">
                            <p>{errorMessage(state.query.error)}</p>
                            <button
                                type="button"
                                className={styles.action}
                                onClick={() => {
                                    void state.query.refetch();
                                }}
                            >
                                Reintentar búsqueda
                            </button>
                        </div>
                    )}
                    {!state.query.isFetching && state.query.data && (
                        <>
                            <p role="status">
                                {state.query.data.meta.total} alimentos
                                encontrados.
                            </p>
                            <ul className={styles.results}>
                                {state.query.data.data.map((food) => (
                                    <li key={food.id}>
                                        <div>
                                            <strong>{food.name}</strong>
                                            <p>
                                                {food.fraction || food.quantity}{' '}
                                                {food.unit} · {food.group}
                                            </p>
                                            {!food.usableReference && (
                                                <p>
                                                    Referencia incompleta:
                                                    captura cantidad y unidad
                                                    manualmente.
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            className={styles.action}
                                            disabled={full}
                                            onClick={() => state.select(food)}
                                            aria-label={`Agregar ingrediente ${food.name}`}
                                        >
                                            Agregar
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {state.query.data.meta.total > 10 && (
                                <nav
                                    className={styles.pagination}
                                    aria-label="Páginas de ingredientes"
                                >
                                    <button
                                        className={styles.action}
                                        type="button"
                                        disabled={state.page <= 1}
                                        onClick={state.previous}
                                    >
                                        Anterior
                                    </button>
                                    <span>Página {state.page}</span>
                                    <button
                                        className={styles.action}
                                        type="button"
                                        disabled={
                                            state.page * 10 >=
                                            state.query.data.meta.total
                                        }
                                        onClick={state.next}
                                    >
                                        Siguiente
                                    </button>
                                </nav>
                            )}
                        </>
                    )}
                    {state.notice && <p role="status">{state.notice}</p>}
                </>
            )}
        </div>
    );
}
