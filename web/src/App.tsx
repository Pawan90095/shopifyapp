import { Page, Card, Tabs, Box } from '@shopify/polaris';
import { useState } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Refunds } from './pages/Refunds';
import { FraudDetection } from './pages/FraudDetection';
import { Billing } from './pages/Billing';
import { Settings } from './pages/Settings';

export function App() {
  const [selectedTab, setSelectedTab] = useState(0);

  const tabs = [
    {
      id: 'dashboard',
      content: 'Dashboard',
    },
    {
      id: 'refunds',
      content: 'Refunds',
    },
    {
      id: 'fraud-detection',
      content: 'Fraud detection',
    },
    {
      id: 'billing',
      content: 'Billing',
    },
    {
      id: 'settings',
      content: 'Settings',
    },
  ];

  return (
    <Page title="Refund Guard" fullWidth>
      <Card>
        <Tabs
          tabs={tabs}
          selected={selectedTab}
          onSelect={setSelectedTab}
        >
          <Box padding="400">
            {selectedTab === 0 && <Dashboard />}
            {selectedTab === 1 && <Refunds />}
            {selectedTab === 2 && <FraudDetection />}
            {selectedTab === 3 && <Billing />}
            {selectedTab === 4 && <Settings />}
          </Box>
        </Tabs>
      </Card>
    </Page>
  );
}
