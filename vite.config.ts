import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            ssr: 'resources/js/ssr.tsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    esbuild: {
        jsx: 'automatic',
    },
    resolve: {
        alias: {
            'ziggy-js': resolve(__dirname, 'vendor/tightenco/ziggy'),
        },
    },
    build: {
        chunkSizeWarningLimit: 1000,
        rollupOptions: {
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom'],
                    inertia: ['@inertiajs/react'],
                    ui: ['sonner', 'lucide-react'],
                },
            },
        },
    },
    // server: {
    //     host: '0.0.0.0', // biar bisa diakses dari IP
    //     port: 5173,
    //     cors: {
    //         origin: ['http://10.113.73.30:8000'], // izinkan Laravel akses
    //         methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    //         allowedHeaders: ['Content-Type', 'Authorization'],
    //     },
    //     strictPort: true,
    //     hmr: {
    //         host: '10.113.73.30', // samakan dengan Laravel host
    //     },
    // },
});
