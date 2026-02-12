import { useEffect, useState } from 'react';
import { useAppBridge } from '@shopify/app-bridge-react';
import { getSessionToken } from '@shopify/app-bridge-utils';

interface Shop {
  id: string;
  name: string;
  domain: string;
  email: string;
}

export function useShopifyApp() {
  const app = useAppBridge();
  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState<Shop | null>(null);
  const [sessionToken, setSessionToken] = useState<string>('');

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const token = await getSessionToken(app);
        setSessionToken(token);
        
        // Fetch shop data
        const response = await fetch('/api/shop', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const shopData = await response.json();
          setShop(shopData);
        }
      } catch (error) {
        console.error('Failed to fetch session:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [app]);

  return { loading, shop, sessionToken };
}