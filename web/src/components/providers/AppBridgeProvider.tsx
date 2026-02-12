import React, { useMemo } from 'react';
import { AppBridgeProvider as Provider } from '@shopify/app-bridge-react';

export function AppBridgeProvider({ children }: { children: React.ReactNode }) {
  const host = useMemo(() => {
    return new URL(window.location.href).searchParams.get('host') || '';
  }, []);

  const config = useMemo(() => {
    return {
      apiKey: process.env.SHOPIFY_API_KEY || '',
      host,
      forceRedirect: true,
    };
  }, [host]);

  if (!config.apiKey || !config.host) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>App Configuration Missing</h1>
        <p>Please ensure you are loading the app through the Shopify Admin.</p>
      </div>
    );
  }

  return (
    <Provider config={config}>
      {children}
    </Provider>
  );
}
