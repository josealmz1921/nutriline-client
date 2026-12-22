import { useEffect } from 'react';

export function useRegistrationPreview() {
    useEffect(() => {
        document.title = 'Crear cuenta · nutri.io';
    }, []);
}
