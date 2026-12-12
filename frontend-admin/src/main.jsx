import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import { savedTheme } from './theme.js'

// before the first paint, so a dark choice doesn't flash light
const theme = savedTheme()
if (theme) document.documentElement.dataset.theme = theme

// nginx sets <base href="/{ADMIN_PATH}/">
const basename = new URL(document.baseURI).pathname.replace(/\/$/, '')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
