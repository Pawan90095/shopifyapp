import { useEffect } from 'react';

export function useShopifyApp() {
  useEffect(() => {
    // Shopify app initialization logic
    console.log('Shopify app initialized');
  }, []);

  return {
    shop: null,
    loading: false,
    error: null
  };
}