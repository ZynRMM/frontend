import { QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp } from 'antd'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import ThemeProvider from './components/ThemeProvider.tsx'
import './styles/index.css'
import { install as installDemo, isDemo } from './services/demo.ts'
import { queryClient } from './services/queryClient.ts'
import { lang } from './i18n'


// Before the first render, so the first query already talks to the demo fleet instead of the network.
if (isDemo()) installDemo()
document.documentElement.lang = lang

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </AntApp>
    </ThemeProvider>
  </StrictMode>,
)
