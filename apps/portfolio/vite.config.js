import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { servePortfolioImage } from './api/portfolio-image.js'

export default defineConfig({
  plugins: [react(), {
    name: 'portfolio-image-api',
    configureServer(server) {
      server.middlewares.use('/api/portfolio-image', (req, res) =>
        servePortfolioImage(req, res, 'http://localhost:5174'))
    },
  }, {
    name: 'preload-portfolio-config-client',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        const configClient = Object.values(bundle ?? {}).find((asset) =>
          asset.type === 'chunk' && asset.facadeModuleId?.endsWith('/src/utils/analytics.js'))
        return configClient ? [{
          tag: 'link',
          attrs: { rel: 'modulepreload', href: `/${configClient.fileName}`, crossorigin: true },
          injectTo: 'head',
        }] : []
      },
    },
  }],
  server: {
    port: 5173,
    strictPort: true,
  },
})
