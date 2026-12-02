import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { BrowserRouter } from 'react-router-dom'
import { UIProvider } from './store/uiStore'
import { QualityProvider } from './store/qualityStore'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <QualityProvider>
        <UIProvider>
          <App />
        </UIProvider>
      </QualityProvider>
    </BrowserRouter>
  </React.StrictMode>
)