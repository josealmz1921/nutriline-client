import { expect, it } from 'vitest';
import css from './index.css?raw';

const tokens = Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/g)].map((match) => [
        match[1],
        match[2]
    ])
);
it('establece etiquetas de 14px y texto de datos de 16px como base del sitio', () => {
    expect(css).toMatch(/--text-xs:\s*0\.875rem;/);
    expect(css).toMatch(/--text-sm:\s*1rem;/);
});
const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => {
        const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
const contrast = (a: string, b: string) => {
    const values = [luminance(tokens[a]), luminance(tokens[b])].sort(
        (x, y) => y - x
    );
    return (values[0] + 0.05) / (values[1] + 0.05);
};

it.each(
    ['surface', 'canvas', 'brand-soft', 'brand-tint'].flatMap((background) =>
        ['text', 'text-secondary', 'text-muted', 'brand'].map((foreground) => [
            foreground,
            background
        ])
    )
)('texto %s sobre %s cumple contraste AA', (foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
});

it.each(['brand', 'brand-hover'])(
    'botón %s con texto blanco cumple contraste AA',
    (background) => {
        expect(contrast('surface', background)).toBeGreaterThanOrEqual(4.5);
    }
);

it.each(['surface', 'canvas', 'brand-soft', 'brand-tint'])(
    'controles y foco sobre %s son distinguibles',
    (background) => {
        expect(contrast('control-border', background)).toBeGreaterThanOrEqual(
            3
        );
        expect(contrast('focus', background)).toBeGreaterThanOrEqual(3);
    }
);
