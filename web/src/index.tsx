import { App } from './App';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProvider } from '@shopify/polaris';
import translations from '@shopify/polaris/locales/en.json';
import '@shopify/polaris/build/esm/styles.css';
import { AppBridgeProvider } from './components/providers/AppBridgeProvider';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider i18n={translations}>
      <AppBridgeProvider>
        <App />
      </AppBridgeProvider>
    </AppProvider>
  </React.StrictMode>,
)
