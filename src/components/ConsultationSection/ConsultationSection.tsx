import type { ReactNode } from 'react';
import Collapsible from '../Collapsible';
import styles from './ConsultationSection.module.css';

export default function ConsultationSection({
    title,
    children,
    collapsible = true,
    defaultOpen = false
}: {
    title: string;
    children: ReactNode;
    collapsible?: boolean;
    defaultOpen?: boolean;
}) {
    if (!collapsible)
        return (
            <section>
                <h3>{title}</h3>
                {children}
            </section>
        );
    return (
        <section
            className={styles.root}
            aria-label={title}
        >
            <Collapsible
                title={title}
                defaultOpen={defaultOpen}
                classes={{
                    button: styles.heading,
                    buttonCollapse: styles.heading,
                    panel: styles.panel
                }}
            >
                {children}
            </Collapsible>
        </section>
    );
}
