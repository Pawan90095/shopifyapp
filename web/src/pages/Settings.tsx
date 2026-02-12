import { Page, Layout, Card, Text, TextField, Button, ButtonGroup, Checkbox, Select } from '@shopify/polaris';
import { useState } from 'react';
import { useQuery, useMutation } from 'react-query';
import { api } from '../utils/api';

export function Settings() {
  const { data: settings, isLoading } = useQuery(
    'settings',
    () => api.get('/api/business/settings').then(res => res.data)
  );

  const [formData, setFormData] = useState(settings || {});

  const updateSettingsMutation = useMutation(
    (data) => api.put('/api/business/settings', data),
    {
      onSuccess: () => {
        // Show success message
      },
      onError: (error) => {
        console.error('Failed to update settings:', error);
      }
    }
  );

  const handleSubmit = () => {
    updateSettingsMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <Page title="Settings">
        <div style={{ padding: '20px' }}>
          <Text as="p">Loading settings...</Text>
        </div>
      </Page>
    );
  }

  return (
    <Page title="Settings">
      <Layout>
        <Layout.Section>
          <Card title="Refund Processing Settings">
            <Card.Section>
              <div style={{ display: 'grid', gap: '16px' }}>
                <TextField
                  label="Auto-Approval Threshold"
                  type="number"
                  min={0}
                  max={100}
                  value={formData.autoApprovalThreshold?.toString() || '30'}
                  onChange={(value) => setFormData({...formData, autoApprovalThreshold: parseInt(value)})}
                  helpText="Fraud score below this threshold will be auto-approved"
                />
                
                <TextField
                  label="Manual Review Threshold"
                  type="number"
                  min={0}
                  max={100}
                  value={formData.manualReviewThreshold?.toString() || '70'}
                  onChange={(value) => setFormData({...formData, manualReviewThreshold: parseInt(value)})}
                  helpText="Fraud score above this threshold requires manual review"
                />
                
                <TextField
                  label="Maximum Daily Refunds"
                  type="number"
                  min={1}
                  value={formData.maxDailyRefunds?.toString() || '100'}
                  onChange={(value) => setFormData({...formData, maxDailyRefunds: parseInt(value)})}
                  helpText="Maximum number of refunds that can be processed per day"
                />
                
                <TextField
                  label="Maximum Refund Amount"
                  type="number"
                  min={0}
                  value={formData.maxRefundAmount?.toString() || '1000'}
                  onChange={(value) => setFormData({...formData, maxRefundAmount: parseFloat(value)})}
                  helpText="Maximum refund amount allowed without special approval"
                />

                <Checkbox
                  label="Require verification for all refunds"
                  checked={formData.verificationRequired || false}
                  onChange={(checked) => setFormData({...formData, verificationRequired: checked})}
                />
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card title="Notification Settings">
            <Card.Section>
              <div style={{ display: 'grid', gap: '16px' }}>
                <Checkbox
                  label="Email notifications"
                  checked={formData.notificationSettings?.email || false}
                  onChange={(checked) => setFormData({
                    ...formData,
                    notificationSettings: {
                      ...formData.notificationSettings,
                      email: checked
                    }
                  })}
                />
                
                <Checkbox
                  label="Dashboard notifications"
                  checked={formData.notificationSettings?.dashboard || false}
                  onChange={(checked) => setFormData({
                    ...formData,
                    notificationSettings: {
                      ...formData.notificationSettings,
                      dashboard: checked
                    }
                  })}
                />
                
                <Checkbox
                  label="Webhook notifications"
                  checked={formData.notificationSettings?.webhook || false}
                  onChange={(checked) => setFormData({
                    ...formData,
                    notificationSettings: {
                      ...formData.notificationSettings,
                      webhook: checked
                    }
                  })}
                />
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card title="Business Hours">
            <Card.Section>
              <div style={{ display: 'grid', gap: '16px' }}>
                <Checkbox
                  label="Enable business hours"
                  checked={formData.businessHours?.enabled || false}
                  onChange={(checked) => setFormData({
                    ...formData,
                    businessHours: {
                      ...formData.businessHours,
                      enabled: checked
                    }
                  })}
                />
                
                <Select
                  label="Timezone"
                  options={[
                    { label: 'UTC', value: 'UTC' },
                    { label: 'EST', value: 'EST' },
                    { label: 'PST', value: 'PST' },
                    { label: 'CST', value: 'CST' },
                  ]}
                  value={formData.businessHours?.timezone || 'UTC'}
                  onChange={(value) => setFormData({
                    ...formData,
                    businessHours: {
                      ...formData.businessHours,
                      timezone: value
                    }
                  })}
                />
                
                <TextField
                  label="Start Time"
                  type="time"
                  value={formData.businessHours?.startTime || '09:00'}
                  onChange={(value) => setFormData({
                    ...formData,
                    businessHours: {
                      ...formData.businessHours,
                      startTime: value
                    }
                  })}
                />
                
                <TextField
                  label="End Time"
                  type="time"
                  value={formData.businessHours?.endTime || '17:00'}
                  onChange={(value) => setFormData({
                    ...formData,
                    businessHours: {
                      ...formData.businessHours,
                      endTime: value
                    }
                  })}
                />
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setFormData(settings)}>Reset</Button>
            <Button variant="primary" onClick={handleSubmit} loading={updateSettingsMutation.isLoading}>
              Save Settings
            </Button>
          </div>
        </Layout.Section>
      </Layout>
    </Page>
  );
}