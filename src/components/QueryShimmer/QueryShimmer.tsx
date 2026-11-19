import styles from './QueryShimmer.module.css';

export default function QueryShimmer({
    kind = 'directory',
    label = 'Cargando datos…'
}: {
    kind?: 'directory' | 'record' | 'history';
    label?: string;
}) {
    return (
        <section
            role="status"
            aria-busy="true"
            className={styles.root}
        >
            <p>{label}</p>
            <div
                aria-hidden="true"
                className={kind === 'record' ? styles.record : styles.rows}
            >
                {Array.from(
                    { length: kind === 'record' ? 3 : 5 },
                    (_, index) => (
                        <div
                            key={index}
                            className={styles.row}
                        >
                            <span className={styles.avatar} />
                            <div>
                                <span className={styles.line} />
                                <span className={styles.short} />
                            </div>
                        </div>
                    )
                )}
            </div>
        </section>
    );
}
