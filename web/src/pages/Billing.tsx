import { Page, Card, Text, Button, InlineStack, Badge, Box } from '@shopify/polaris';
import { useEffect, useState, useCallback } from 'react';
import { Redirect } from '@shopify/app-bridge/actions';
import { api, getAppBridge, ApiError } from '../utils/api';

export function Billing() {
  const [hasPayment, setHasPayment] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.get('/api/subscriptions/check');
      setHasPayment(!!result.hasPayment);
    } catch (err: any) {
      setHasPayment(null);
      setError(err?.message || 'Failed to check billing status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleSubscribe = async (planName: string) => {
    try {
      setError(null);
      setLoadingPlan(planName);
      const result = await api.post('/api/subscriptions/subscribe', { planName });
      if (result.confirmationUrl) {
        const app = getAppBridge();
        if (app) {
          const redirect = Redirect.create(app);
          redirect.dispatch(Redirect.Action.REMOTE, result.confirmationUrl);
          return;
        }
        window.top?.location.assign(result.confirmationUrl);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.data?.authUrl) {
        const app = getAppBridge();
        const authUrl = new URL(err.data.authUrl, window.location.origin).toString();
        
        if (app) {
          const redirect = Redirect.create(app);
          redirect.dispatch(Redirect.Action.REMOTE, authUrl);
          return;
        }
        window.top?.location.assign(authUrl);
        return;
      }
      setError(err?.message || 'Failed to start billing');
    } finally {
      setLoadingPlan(null);
    }
  };

  const statusLabel = loading ? 'Checking...' : hasPayment ? 'Active' : error ? 'Unable to check' : 'Not active';
  const statusTone = loading ? 'info' : hasPayment ? 'success' : error ? 'critical' : 'warning';

  return (
    <Page title="Billing & Subscription">
      <Card>
        <InlineStack align="space-between" blockAlign="center">
          <Text variant="headingMd" as="h2">
            Current status
          </Text>
          <Badge tone={statusTone}>
            {statusLabel}
          </Badge>
        </InlineStack>
        <Box paddingBlockStart="400">
          <Text variant="bodyMd" as="p">
            Choose a plan to enable automatic refund processing and fraud detection for this shop.
          </Text>
        </Box>
        {error && (
          <Box paddingBlockStart="200">
            <Text variant="bodyMd" as="p">
              {error}
            </Text>
          </Box>
        )}
        {error && (
          <Box paddingBlockStart="200">
            <Button onClick={checkStatus}>Retry status check</Button>
          </Box>
        )}
      </Card>

      <Box paddingBlockStart="400">
        <InlineStack gap="400">
          <Card>
            <Text variant="headingMd" as="h2">
              Starter Plan
            </Text>
            <Text variant="bodyMd" as="p">
              $0 / month · Basic fraud checks.
            </Text>
            <Box paddingBlockStart="200">
              <Button
                variant="primary"
                loading={loadingPlan === 'Starter Plan'}
                disabled={loading}
                onClick={() => handleSubscribe('Starter Plan')}
              >
                Select Starter
              </Button>
            </Box>
          </Card>
          <Card>
            <Text variant="headingMd" as="h2">
              Pro Plan
            </Text>
            <Text variant="bodyMd" as="p">
              $19 / month · Advanced automation and analytics.
            </Text>
            <Box paddingBlockStart="200">
              <Button
                variant="primary"
                loading={loadingPlan === 'Pro Plan'}
                disabled={loading}
                onClick={() => handleSubscribe('Pro Plan')}
              >
                Select Pro
              </Button>
            </Box>
          </Card>
          <Card>
            <Text variant="headingMd" as="h2">
              Enterprise Plan
            </Text>
            <Text variant="bodyMd" as="p">
              $49 / month · Highest limits and priority support.
            </Text>
            <Box paddingBlockStart="200">
              <Button
                variant="primary"
                loading={loadingPlan === 'Enterprise Plan'}
                disabled={loading}
                onClick={() => handleSubscribe('Enterprise Plan')}
              >
                Select Enterprise
              </Button>
            </Box>
          </Card>
        </InlineStack>
      </Box>
    </Page>
  );
}
