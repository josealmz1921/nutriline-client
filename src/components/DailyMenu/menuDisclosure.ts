export function hasMenuErrors(error: unknown): boolean {
    if (Array.isArray(error)) return error.some(hasMenuErrors);
    if (error && typeof error === 'object')
        return Object.values(error).some(hasMenuErrors);
    return typeof error === 'string' && error.length > 0;
}
