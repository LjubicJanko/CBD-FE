import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import basicSsl from '@vitejs/plugin-basic-ssl';

declare const process: { env: Record<string, string | undefined> };
const useHttps = process.env.HTTPS === 'true';

export default defineConfig({
    server: {
        host: true,
    },
    plugins: [
        react(),
        ...(useHttps ? [basicSsl()] : []),
        VitePWA({
            registerType: 'autoUpdate',
            injectRegister: false,
            workbox: {
                globIgnores: ['**/node_modules/**/*', '**/jerseyScene-*.js'],
            },
            manifest: {
                id: '/',
                name: 'CBD',
                short_name: 'CBD',
                start_url: '/',
                display: 'standalone',
                display_override: ['standalone', 'minimal-ui'],
                categories: ['business', 'productivity'],
                lang: 'en',
                background_color: '#2F2F2F',
                theme_color: '#2F2F2F',
                shortcuts: [
                    {
                        name: 'Track Order',
                        url: '/track',
                    },
                    {
                        name: 'Login',
                        url: '/login',
                    },
                ],
                icons: [
                    {
                        src: 'cbd-192x192.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: 'cbd-android-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: 'cbd-android-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                    {
                        src: 'cbd-iOS-1024.png',
                        sizes: '1024x1024',
                        type: 'image/png',
                        purpose: 'any',
                    },
                ],
            },
        }),
    ],
});
