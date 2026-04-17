import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import axios from 'axios';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from './hooks/use-appearance';

// Initialize theme BEFORE creating React app
initializeTheme();

// Helper function to refresh CSRF token
const refreshCsrfToken = async (): Promise<string | null> => {
    try {
        const response = await fetch('/csrf-token', {
            credentials: 'same-origin',
        });
        const data = await response.json();

        // Update CSRF token in meta tag
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        if (csrfMeta) {
            csrfMeta.setAttribute('content', data.token);
        }

        // Update axios default headers
        axios.defaults.headers.common['X-CSRF-TOKEN'] = data.token;

        return data.token;
    } catch {
        return null;
    }
};

// Axios interceptor to handle 419 CSRF token expired (for non-Inertia axios requests)
let isRefreshingToken = false;
let failedQueue: Array<{
    resolve: (value?: unknown) => void;
    reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown = null) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve();
        }
    });
    failedQueue = [];
};

axios.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Handle 419 Page Expired (CSRF token mismatch)
        if (error.response?.status === 419 && !originalRequest._retry) {
            if (isRefreshingToken) {
                // If already refreshing, queue this request
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then(() => axios(originalRequest));
            }

            originalRequest._retry = true;
            isRefreshingToken = true;

            try {
                const newToken = await refreshCsrfToken();

                if (newToken) {
                    // Update the original request with new token
                    originalRequest.headers['X-CSRF-TOKEN'] = newToken;
                }

                processQueue();
                isRefreshingToken = false;

                // Retry the original request
                return axios(originalRequest);
            } catch (refreshError) {
                processQueue(refreshError);
                isRefreshingToken = false;

                // If refresh fails, reload the page
                window.location.reload();
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    },
);

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';
const pageModules = import.meta.glob('./pages/**/*.tsx');
const fallbackPageModules = {
    './pages/persediaan/MasterKodefikasiBarang.tsx': () => import('./pages/persediaan/MasterKodefikasiBarang'),
};

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, { ...pageModules, ...fallbackPageModules }),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
