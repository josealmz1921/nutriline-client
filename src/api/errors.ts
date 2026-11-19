export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly requestId?: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}
export const errorMessage = (error: unknown) =>
    error instanceof ApiError
        ? `${error.message}${error.requestId ? ` Referencia: ${error.requestId}` : ''}`
        : 'No se pudo completar la operación. Inténtalo de nuevo.';
