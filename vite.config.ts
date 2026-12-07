import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function emitVersionJsonPlugin(buildId: string): Plugin {
  return {
    name: 'emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ buildId }, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig(() => {
  const base =
    process.env.BASE_PATH ||
    (process.env.GITHUB_ACTIONS === 'true' ? '/SSC-CGL/' : '/');
  const releaseMode =
    process.env.APP_RELEASE_MODE === 'maintenance' ? 'maintenance' : 'standard';
  const buildId = Date.now().toString();
  const appVersion =
    process.env.APP_VERSION ||
    (process.env.GITHUB_SHA ? `2.5.0-${process.env.GITHUB_SHA.slice(0, 7)}` : '2.5.0');
  const appBuildTime = new Date().toISOString();

  return {
    base,

    define: {
      'import.meta.env.VITE_BUILD_ID': JSON.stringify(buildId),
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD_TIME__: JSON.stringify(appBuildTime),
      __APP_CACHE_VERSION__: JSON.stringify('network-direct-no-sw'),
      __APP_RELEASE_MODE__: JSON.stringify(releaseMode),
    },

    plugins: [react(), tailwindcss(), emitVersionJsonPlugin(buildId)],

    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        '@app-entry': path.resolve(
          import.meta.dirname,
          releaseMode === 'maintenance' ? 'src/MaintenanceApp.tsx' : 'src/App.tsx'
        ),
      },
    },

    optimizeDeps: {
      entries: ['index.html', 'src/App.tsx', 'src/components/*.tsx'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'motion/react',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },

    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/firebase/') || id.includes('/@firebase/')) {
              return 'vendor-firebase';
            }
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('/lucide-react/')) {
              return 'vendor-icons';
            }
            if (id.includes('/motion/') || id.includes('/framer-motion/')) {
              return 'vendor-motion';
            }
            if (id.includes('/pdfjs-dist/')) {
              return 'vendor-pdf';
            }
            return undefined;
          },
        },
      },
    },

    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },

    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
    },
  };
});