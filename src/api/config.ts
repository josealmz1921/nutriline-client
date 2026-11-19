export const isApiMode = () => import.meta.env.VITE_DATA_SOURCE !== 'demo';
export function apiUrl(path: string) {
    if (!path.startsWith('/') || path.startsWith('//'))
        throw new Error('Ruta de API inválida');
    const base = (
        import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1'
    ).replace(/\/$/, '');
    const url = new URL(base);
    if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
    )
        throw new Error('Configuración de API inválida');
    return `${base}${path}`;
}
