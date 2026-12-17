import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import LicenseGate from './license/LicenseGate.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LicenseGate>
      {(license) => <App license={license} />}
    </LicenseGate>
  </StrictMode>,
)
