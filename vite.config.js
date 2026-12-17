import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const project = process.env.PROJECT;

if (!project) {
    throw new Error('Missing PROJECT environment variable. Run: npm run dev -- <project-folder>');
}

const projectDir = path.resolve(__dirname, 'projects', project);

export default defineConfig({
    resolve: {
        alias: {
            '@shared': path.resolve(__dirname, 'components'),
        },
    },
    build: {
        outDir: path.resolve(projectDir, 'dist'),
        emptyOutDir: true,
        sourcemap: true,
        rollupOptions: {
            input: path.resolve(projectDir, 'main.js'),
            output: {
                entryFileNames: 'main.js',
                chunkFileNames: 'chunks/[name]-[hash].js',
                assetFileNames: (assetInfo) => {
                    if (assetInfo.name && assetInfo.name.endsWith('.css')) {
                        return 'main.css';
                    }
                    return 'assets/[name]-[hash][extname]';
                },
            },
        },
    },
});