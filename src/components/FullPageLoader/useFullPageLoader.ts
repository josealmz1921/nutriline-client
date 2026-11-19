import { useEffect, useState } from 'react';

export function useFullPageLoader() {
    const [reducedMotion, setReducedMotion] = useState(
        () =>
            typeof window.matchMedia !== 'function' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return;
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const change = () => setReducedMotion(media.matches);
        media.addEventListener?.('change', change);
        return () => media.removeEventListener?.('change', change);
    }, []);
    return { reducedMotion };
}
