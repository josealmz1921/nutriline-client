import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, loadEnv } from 'vite';

const dist = resolve('dist');
const env = { ...loadEnv('production', process.cwd()), ...process.env };
const isPreview =
    env.VITE_DATA_SOURCE === 'demo' ||
    Boolean(env.VERCEL_ENV && env.VERCEL_ENV !== 'production');
const siteUrl = env.VITE_PUBLIC_SITE_URL
    ? new URL(env.VITE_PUBLIC_SITE_URL)
    : null;

if (
    siteUrl &&
    (siteUrl.protocol !== 'https:' ||
        siteUrl.username ||
        siteUrl.password ||
        siteUrl.pathname !== '/' ||
        siteUrl.search ||
        siteUrl.hash)
) {
    throw new Error(
        'VITE_PUBLIC_SITE_URL debe ser un origen HTTPS sin rutas ni credenciales.'
    );
}

const canonical = !isPreview && siteUrl ? siteUrl.href : null;
const escapeHtml = (value) =>
    value
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');

const scratch = await mkdtemp(resolve('node_modules/.nutri-prerender-'));
try {
    await build({
        build: {
            ssr: 'src/prerenderHome.tsx',
            outDir: scratch,
            copyPublicDir: false,
            rollupOptions: { output: { entryFileNames: 'home.mjs' } }
        }
    });
    const { renderHome, homeTitle, homeDescription } = await import(
        pathToFileURL(resolve(scratch, 'home.mjs')).href
    );
    const shell = await readFile(resolve(dist, 'index.html'), 'utf8');
    const title = escapeHtml(homeTitle);
    const description = escapeHtml(homeDescription);
    const structuredData = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'nutri.io',
        description: homeDescription,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        ...(canonical ? { url: canonical } : {})
    }).replaceAll('<', '\\u003c');

    const head = [
        `<title>${title}</title>`,
        `<meta name="description" content="${description}" />`,
        '<meta property="og:type" content="website" />',
        '<meta property="og:site_name" content="nutri.io" />',
        `<meta property="og:title" content="${title}" />`,
        `<meta property="og:description" content="${description}" />`,
        '<meta name="twitter:card" content="summary" />',
        `<meta name="twitter:title" content="${title}" />`,
        `<meta name="twitter:description" content="${description}" />`,
        canonical
            ? `<link rel="canonical" href="${escapeHtml(canonical)}" />`
            : '<meta name="robots" content="noindex, follow" />',
        ...(canonical
            ? [`<meta property="og:url" content="${escapeHtml(canonical)}" />`]
            : []),
        `<script type="application/ld+json">${structuredData}</script>`
    ].join('\n        ');

    const root = '<div id="root"></div>';
    if (!shell.includes(root) || !shell.includes('<title>nutri.io</title>')) {
        throw new Error(
            'No se encontraron los marcadores HTML para prerenderizar la portada.'
        );
    }
    const home = shell
        // The public page only uses real links; it doesn't need the clinical app bundle.
        .replace(/<script\b[^>]*\btype="module"[^>]*>\s*<\/script>\s*/g, '')
        .replace(
            /<meta\s+name="robots"\s+content="noindex, follow"\s*\/?>\s*/,
            ''
        )
        .replace('<title>nutri.io</title>', () => head)
        .replace(root, () => `<div id="root">${renderHome()}</div>`);

    const outputs = [
        writeFile(resolve(dist, 'app.html'), shell),
        writeFile(resolve(dist, 'index.html'), home),
        writeFile(
            resolve(dist, 'robots.txt'),
            `User-agent: *\nAllow: /\n${canonical ? `Sitemap: ${new URL('sitemap.xml', canonical).href}\n` : ''}`
        )
    ];

    if (canonical) {
        outputs.push(
            writeFile(
                resolve(dist, 'sitemap.xml'),
                `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHtml(canonical)}</loc></url></urlset>\n`
            )
        );
    }
    await Promise.all(outputs);
} finally {
    await rm(scratch, { recursive: true, force: true });
}
