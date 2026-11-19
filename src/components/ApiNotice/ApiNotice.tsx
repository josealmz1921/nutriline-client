import { Link } from 'react-router-dom';
import styles from './ApiNotice.module.css';

export default function ApiNotice({
    title,
    message,
    onRetry,
    actionLabel = 'Reintentar',
    error = false
}: {
    title: string;
    message: string;
    onRetry?: () => void;
    actionLabel?: string;
    error?: boolean;
}) {
    return (
        <section
            className={styles.root}
            role={error ? 'alert' : undefined}
        >
            <h1>{title}</h1>
            <p>{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                >
                    {actionLabel}
                </button>
            )}
            <Link to="/dashboard/pacientes">Ir a pacientes</Link>
        </section>
    );
}
