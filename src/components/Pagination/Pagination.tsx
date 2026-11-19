import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { usePagination, type PaginationProps } from './usePagination';
import styles from './Pagination.module.css';

export default function Pagination(props: PaginationProps) {
    const {
        page,
        total,
        first,
        last,
        itemLabel,
        ariaLabel,
        busy = false,
        previousLabel = 'Página anterior',
        nextLabel = 'Página siguiente'
    } = props;
    const { pages, count, changePage } = usePagination(props);
    return (
        <div
            className={styles.root}
            aria-busy={busy}
        >
            <p
                className={styles.summary}
                role="status"
            >
                {total && first > 0 ? `${first}–${last}` : '0'} de {total}{' '}
                {itemLabel}
                {busy && <span> · Actualizando…</span>}
            </p>
            <div className={styles.controls}>
                <nav
                    className={styles.pages}
                    aria-label={ariaLabel}
                >
                    <button
                        type="button"
                        className={styles.arrow}
                        aria-label={previousLabel}
                        title={previousLabel}
                        disabled={busy || page <= 1}
                        onClick={() => changePage(page - 1)}
                    >
                        <LuChevronLeft aria-hidden="true" />
                    </button>
                    {pages.map((value) =>
                        typeof value === 'string' ? (
                            <span
                                className={styles.gap}
                                key={value}
                                aria-hidden="true"
                            >
                                …
                            </span>
                        ) : (
                            <button
                                type="button"
                                key={value}
                                className={
                                    value === page
                                        ? styles.current
                                        : value === 1 || value === count
                                          ? styles.page
                                          : styles.neighbor
                                }
                                aria-label={`Página ${value}`}
                                aria-current={
                                    value === page ? 'page' : undefined
                                }
                                disabled={busy}
                                onClick={() => changePage(value)}
                            >
                                {value}
                            </button>
                        )
                    )}
                    <button
                        type="button"
                        className={styles.arrow}
                        aria-label={nextLabel}
                        title={nextLabel}
                        disabled={busy || page >= count}
                        onClick={() => changePage(page + 1)}
                    >
                        <LuChevronRight aria-hidden="true" />
                    </button>
                </nav>
                <span className={styles.position}>
                    Página {page} de {count}
                </span>
            </div>
        </div>
    );
}
