import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
    resolve: {
        alias: { '@/src': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    plugins: [
        tailwindcss(),
        react(),
        babel({ presets: [reactCompilerPreset()] }),
        {
            name: 'nutri-preview-app-fallback',
            configurePreviewServer(server) {
                server.middlewares.use((request, _response, next) => {
                    const url = new URL(request.url ?? '/', 'http://localhost');
                    const accept = request.headers.accept;
                    if (
                        (request.method === 'GET' ||
                            request.method === 'HEAD') &&
                        (!accept ||
                            accept.includes('text/html') ||
                            accept.includes('*/*')) &&
                        url.pathname !== '/' &&
                        !/\.[^/]+$/.test(url.pathname)
                    ) {
                        request.url = '/app.html';
                    }
                    next();
                });
            }
        }
    ]
});
