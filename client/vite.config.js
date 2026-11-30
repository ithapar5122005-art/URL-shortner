import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';

const clientRoot = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(clientRoot, '..');

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, projectRoot, '');
    const backendTarget = env.BACKEND_URL || `http://127.0.0.1:${env.PORT || 8000}`;

    return {
        root: clientRoot,
        plugins: [react()],
        server: {
            host: '127.0.0.1',
            proxy: {
                '/api': {
                    target: backendTarget,
                    changeOrigin: true,
                },
                '^/[A-Za-z0-9_-]{3,64}$': {
                    target: backendTarget,
                    changeOrigin: true,
                },
            },
        },
        build: {
            outDir: resolve(clientRoot, 'dist'),
            emptyOutDir: true,
        },
    };
});
