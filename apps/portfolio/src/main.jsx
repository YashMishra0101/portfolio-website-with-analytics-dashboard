import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  // The dashboard previously could take this port and cache its HTML at the root scope.
  const serviceWorker = navigator.serviceWorker
  const dashboardScript = new URL('/dev-sw.js?dev-sw', window.location.origin).href
  serviceWorker.getRegistration().then(async (registration) => {
    if (registration?.active?.scriptURL !== dashboardScript) return
    const wasControlled = serviceWorker.controller?.scriptURL === dashboardScript
    if (await registration.unregister() && wasControlled) window.location.reload()
  }).catch((error) => console.warn('Could not remove the old dashboard development worker', error))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
