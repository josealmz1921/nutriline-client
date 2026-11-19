import { lazy, Suspense } from 'react';
import { LuSalad } from 'react-icons/lu';
import { useFullPageLoader } from './useFullPageLoader';
import styles from './FullPageLoader.module.css';

const NutritionAnimation = lazy(() => import('../NutritionAnimation'));
export default function FullPageLoader({
    message = 'Preparando tu espacio de nutrición…'
}: {
    message?: string;
}) {
    const { reducedMotion } = useFullPageLoader();
    const illustration = (
        <LuSalad
            className={styles.illustration}
            aria-hidden="true"
        />
    );
    return (
        <section
            role="status"
            aria-live="polite"
            aria-busy="true"
            className={styles.root}
        >
            {reducedMotion ? (
                illustration
            ) : (
                <Suspense fallback={illustration}>
                    <NutritionAnimation />
                </Suspense>
            )}
            <strong>nutri.io</strong>
            <p>{message}</p>
            <span>
                No cierres esta pantalla mientras comprobamos la sesión.
            </span>
        </section>
    );
}
