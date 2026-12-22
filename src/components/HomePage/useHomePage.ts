import { useEffect } from 'react';
import { homeTitle } from './homeContent';

export function useHomePage() {
    useEffect(() => {
        document.title = homeTitle;
    }, []);
}
