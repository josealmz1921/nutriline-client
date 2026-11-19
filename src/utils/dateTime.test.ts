import { expect, it } from 'vitest';
import {
    formatDateOnly,
    formatInstantDate,
    formatInstantTime,
    formatLocalDateTime,
    formatTimeZone
} from './dateTime';

it('presenta la fecha local en español sin convertirla a la zona del navegador', () => {
    expect(formatLocalDateTime('2026-11-05T10:15')).toBe(
        '5 de noviembre de 2026, 10:15 h'
    );
    expect(formatLocalDateTime('2026-11-05T00:05:30')).toBe(
        '5 de noviembre de 2026, 00:05 h'
    );
    expect(formatLocalDateTime('2024-02-29T23:59')).toBe(
        '29 de febrero de 2024, 23:59 h'
    );
});
it.each([
    '2026-02-30T10:15',
    '2026-11-05T25:15',
    '2026-11-05T10:60',
    '2026-11-05T10:15Z',
    'ayer'
])('no normaliza ni convierte una fecha local inválida: %s', (value) => {
    expect(formatLocalDateTime(value)).toBe('Fecha no válida');
});
it('distingue fecha ausente y zona legible sin modificar el identificador original', () => {
    expect(formatLocalDateTime(null)).toBe('Sin fecha registrada');
    expect(formatTimeZone('America/Mexico_City')).toBe('Ciudad de México');
    expect(formatTimeZone('America/Argentina/Buenos_Aires')).toBe(
        'Buenos Aires'
    );
    expect(formatTimeZone('America/New_York')).toBe('America / New York');
    expect(formatTimeZone('UTC')).toContain('UTC');
});
it('formatea nacimientos y días de menú sin desplazarlos por la zona horaria', () => {
    expect(formatDateOnly('2026-11-22')).toBe('22 de noviembre de 2026');
    expect(formatDateOnly('2024-02-29')).toBe('29 de febrero de 2024');
    expect(formatDateOnly('2026-02-30')).toBe('Fecha no válida');
    expect(formatDateOnly('2026-11-22T00:00')).toBe('Fecha no válida');
});
it('convierte instantes a la zona elegida y usa horario de 24 horas sin repetir la fecha', () => {
    expect(
        formatInstantDate('2026-11-22T18:00:00Z', 'America/Mexico_City')
    ).toBe('22 de noviembre de 2026');
    expect(
        formatInstantTime('2026-11-22T18:00:00Z', 'America/Mexico_City')
    ).toBe('12:00');
    expect(
        formatInstantDate('2026-11-22T05:00:00Z', 'America/Mexico_City')
    ).toBe('21 de noviembre de 2026');
    expect(
        formatInstantTime('2026-11-22T05:00:00Z', 'America/Mexico_City')
    ).toBe('23:00');
});
