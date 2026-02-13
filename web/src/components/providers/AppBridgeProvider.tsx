import React, { useEffect, useMemo } from 'react';
import { createApp } from '@shopify/app-bridge';

export function AppBridgeProvider({ children }: { children: React.ReactNode }) {
  const host = useMemo(() => {
    return new URL(window.location.href).searchParams.get('host') || '';
  }, []);

  const apiKey =
    (window as any).__SHOPIFY_API_KEY__ ||
    (import.meta as any).env?.VITE_SHOPIFY_API_KEY ||
    '';

  const config = useMemo(
    () => ({
      apiKey,
      host,
      forceRedirect: true,
    }),
    [apiKey, host],
  );

  if (!config.apiKey || !config.host) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>App Configuration Missing</h1>
        <p>Please ensure you are loading the app through the Shopify Admin.</p>
      </div>
    );
  }

  useEffect(() => {
    const app = createApp(config);
    (window as any).__APP_BRIDGE_APP__ = app;
  }, [config]);

  return <React.Fragment>{children}</React.Fragment>;
}
