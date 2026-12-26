import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const SERVER_ENV_KEYS = [
  'ADMIN_UID',
  'ADMIN_SECURITY_KEY',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
]

// Dev-only middleware so `pnpm run dev` can serve /api/verify-mfa locally without `vercel dev`.
function localVerifyMfaPlugin(env) {
  return {
    name: 'local-verify-mfa-api',
    apply: 'serve',
    configureServer(server) {
      for (const key of SERVER_ENV_KEYS) {
        if (env[key] && !process.env[key]) {
          process.env[key] = env[key]
        }
      }

      server.middlewares.use('/api/verify-mfa', async (req, res) => {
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
            const { default: handler } = await import('./api/verify-mfa.js')
            await handler(req, wrappedRes)
          } catch (err) {
            console.error('[local-verify-mfa-api]', err?.message || err)
            if (!res.writableEnded) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ error: 'Local verification API error.' }))
            }
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      localVerifyMfaPlugin(env),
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
        },
        devOptions: {
          enabled: true
        }
      })
    ],
  }
})
