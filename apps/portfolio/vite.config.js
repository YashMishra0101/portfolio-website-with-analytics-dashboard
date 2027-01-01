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
  }],
  server: {
    port: 5173,
    strictPort: true,
  },
})
