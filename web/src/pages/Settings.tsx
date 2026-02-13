import { Page, Card, Text, InlineStack, Button, TextField, Box } from '@shopify/polaris';
import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';

export function Settings() {
  const [settings, setSettings] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get('/api/business/settings');
      setSettings(data);
    } catch (err: any) {
      setSettings(null);
      setError(err?.message || 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = useCallback(
    async () => {
      if (!settings) return;
      try {
        setError(null);
        setIsSaving(true);
        const result = await api.put('/api/business/settings', settings);
        setSettings(result.settings || settings);
      } catch (err: any) {
        setError(err?.message || 'Failed to save settings');
      } finally {
        setIsSaving(false);
      }
    },
    [settings],
  );

  return (
    <Page title="Settings">
      <Card>
        <Text variant="headingMd" as="h2">Refund processing settings</Text>
        {isLoading && (
          <Box paddingBlockStart="200">
            <Text variant="bodyMd" as="p">Loading settings...</Text>
          </Box>
        )}
        {!isLoading && !settings && (
          <Box paddingBlockStart="200">
            {error && (
              <Box paddingBlockEnd="200">
                <Text variant="bodyMd" as="p">
                  {error}
                </Text>
              </Box>
            )}
            <Button onClick={fetchSettings}>Retry</Button>
          </Box>
        )}
        {settings && (
          <Box paddingBlockStart="400">
            <InlineStack gap="400">
              <TextField
                label="Auto-approval fraud score threshold"
                autoComplete="off"
                type="number"
                value={settings.autoApprovalThreshold?.toString() || ''}
                onChange={(value) =>
                  setSettings({
                    ...settings,
                    autoApprovalThreshold: Number(value),
                  })
                }
              />
              <TextField
                label="Manual review fraud score threshold"
                autoComplete="off"
                type="number"
                value={settings.manualReviewThreshold?.toString() || ''}
                onChange={(value) =>
                  setSettings({
                    ...settings,
                    manualReviewThreshold: Number(value),
                  })
                }
              />
            </InlineStack>
            <Box paddingBlockStart="200">
              <TextField
                label="Maximum refund amount (USD)"
                autoComplete="off"
                type="number"
                value={settings.maxRefundAmount?.toString() || ''}
                onChange={(value) =>
                  setSettings({
                    ...settings,
                    maxRefundAmount: Number(value),
                  })
                }
              />
            </Box>
            <Box paddingBlockStart="200">
              <InlineStack gap="200" blockAlign="center">
                <Text variant="bodyMd" as="p">Verification required for high-risk refunds</Text>
                <Button
                  onClick={() =>
                    setSettings({
                      ...settings,
                      verificationRequired: !settings.verificationRequired,
                    })
                  }
                  variant={settings.verificationRequired ? 'primary' : 'secondary'}
                >
                  {settings.verificationRequired ? 'Enabled' : 'Disabled'}
                </Button>
              </InlineStack>
            </Box>
            <Box paddingBlockStart="400">
              <Button variant="primary" onClick={handleSave} loading={isSaving}>
                Save settings
              </Button>
            </Box>
            {error && (
              <Box paddingBlockStart="200">
                <Text variant="bodyMd" as="p">
                  {error}
                </Text>
              </Box>
            )}
          </Box>
        )}
      </Card>
    </Page>
  );
}
