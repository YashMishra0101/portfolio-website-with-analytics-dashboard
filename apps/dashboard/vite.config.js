import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const SERVER_ENV_KEYS = [
  'ADMIN_UID',
  'ADMIN_SECURITY_KEY',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
  'PROXYCHECK_API_KEY',
  'CLOUDINARY_URL',
]

// Dev-only middleware for dashboard API routes.
function localDashboardApiPlugin(env) {
  return {
    name: 'local-dashboard-api',
    apply: 'serve',
    configureServer(server) {
      for (const key of SERVER_ENV_KEYS) {
        if (env[key] && !process.env[key]) {
          process.env[key] = env[key]
        }
      }

      const routes = [
        ['/api/verify-mfa', () => import('./api/verify-mfa.js')],
        ['/api/visit-networks', () => import('./api/visit-networks.js')],
      ]

      server.middlewares.use('/api/portfolio-images', (req, res, next) => {
        import('./api/portfolio-images.js').then(({ default: handler }) => handler(req, res)).catch(next)
      })

      for (const [path, loadHandler] of routes) {
        server.middlewares.use(path, (req, res) => {
          const chunks = []
          let totalBytes = 0
          req.on('data', (chunk) => {
            totalBytes += chunk.length
            if (totalBytes <= 16384) chunks.push(chunk)
          })
          req.on('end', async () => {
            if (totalBytes > 16384) {
              res.statusCode = 413
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ error: 'Payload too large' }))
              return
            }

            req.body = chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : ''
            const wrappedRes = {
              setHeader: (k, v) => res.setHeader(k, v),
              status(code) {
                res.statusCode = code
                return wrappedRes
              },
              json(payload) {
                res.end(JSON.stringify(payload))
                return wrappedRes
              },
            }

            try {
              const { default: handler } = await loadHandler()
              await handler(req, wrappedRes)
            } catch (err) {
              console.error(`[local-dashboard-api] ${path}`, err?.message || err)
              if (!res.writableEnded) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.end(JSON.stringify({ error: 'Local API error.' }))
              }
            }
          })
        })
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    server: {
      port: 5174,
      strictPort: true,
    },
    plugins: [
      react(),
      localDashboardApiPlugin(env),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.png', 'pwa-icon-192.png', 'pwa-icon-512.png'],
        manifest: {
          name: 'Dashboard',
          short_name: 'Dashboard',
          version: '4.0.0',
          description: 'Admin control center for portfolio management and analytics',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: 'pwa-icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable'
            },
            {
              src: 'pwa-icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        workbox: {
          navigateFallbackDenylist: [/^\/api\//],
        }
      })
    ],
  }
})
