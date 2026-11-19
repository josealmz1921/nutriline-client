const zoneNames: Record<string, string> = {
    'America/Mexico_City': 'Ciudad de México',
    'America/Monterrey': 'Monterrey',
    'America/Merida': 'Mérida',
    'America/Cancun': 'Cancún',
    'America/Tijuana': 'Tijuana',
    'America/Hermosillo': 'Hermosillo',
    'America/Chihuahua': 'Chihuahua',
    'America/Ciudad_Juarez': 'Ciudad Juárez',
    'America/Bogota': 'Bogotá',
    'America/Lima': 'Lima',
    'America/Argentina/Buenos_Aires': 'Buenos Aires',
    'Europe/Madrid': 'Madrid',
    UTC: 'Tiempo universal coordinado (UTC)'
};

export const formatTimeZone = (zone: string) =>
    zoneNames[zone] ?? zone.replaceAll('_', ' ').replaceAll('/', ' / ');

export function formatDateOnly(value: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Fecha no válida';
    const date = new Date(`${value}T00:00:00Z`);
    if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    )
        return 'Fecha no válida';
    return new Intl.DateTimeFormat('es-MX', {
        dateStyle: 'long',
        timeZone: 'UTC'
    }).format(date);
}

export const formatInstantDate = (value: string, timeZone: string) =>
    new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone }).format(
        new Date(value)
    );
export const formatInstantTime = (value: string, timeZone: string) =>
    new Intl.DateTimeFormat('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone
    }).format(new Date(value));

// A stored wall-clock time is not an instant: never apply the browser's zone.
export function formatLocalDateTime(value: string | null | undefined): string {
    if (!value) return 'Sin fecha registrada';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value))
        return 'Fecha no válida';
    const date = new Date(`${value}Z`);
    if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 16) !== value.slice(0, 16)
    )
        return 'Fecha no válida';
    return `${new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' }).format(date)}, ${value.slice(11, 16)} h`;
}
